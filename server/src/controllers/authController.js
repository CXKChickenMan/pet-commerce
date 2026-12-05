const fs = require('fs/promises')
const path = require('path')
const crypto = require('crypto')
const pool = require('../config/db')
const redis = require('../config/redis')
const jwt = require('jsonwebtoken')
const SMS = require('@alicloud/sms-sdk')
const {encryptPhoneNumber,decryptPhoneNumber,hashPhoneNumber} = require('../utils/phonenumber')
const { success, fail } = require('../utils/response')

const ACCESS_TOKEN_EXPIRES_IN = '15m'
const REFRESH_TOKEN_EXPIRES_IN = '7d'
const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60 // 604800 秒

// 统一签发双 Token（accessToken 15分钟 + refreshToken 7天并存入 Redis）
const issueTokens = async (userId) => {
    const jti = crypto.randomUUID()
    const accessToken = jwt.sign(
        { user_id: userId, type: 'access' },
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
    )
    const refreshToken = jwt.sign(
        { user_id: userId, jti, type: 'refresh' },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
    )
    // 将 refreshToken 的唯一标识 jti 存入 Redis，7 天后自动过期
    await redis.set(`auth:refresh:${jti}`, String(userId), 'EX', REFRESH_TOKEN_TTL_SECONDS)
    return { accessToken, refreshToken }
}

// 获取当天日期字符串（YYYYMMDD），用于每日短信发送次数统计
const getTodayString = () => {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}${m}${d}`
}

// 仅本地开发测试用：直接用数据库里的测试用户签发真实 JWT
const testLogin = async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return fail(res, 403, '生产环境禁止使用测试登录')
    }

    const { user_id = 1 } = req.body || {}
    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [user_id])
    const userInfo = rows[0]
    if (!userInfo) {
        return fail(res, 404, '测试用户不存在')
    }

    const { accessToken, refreshToken } = await issueTokens(userInfo.user_id)

    return success(
        res,
        {
            accessToken,
            refreshToken,
            user: {
                user_id: userInfo.user_id,
                username: userInfo.nickname,
                nickname: userInfo.nickname,
                avatar: userInfo.avatar,
                phone: decryptPhoneNumber(userInfo.phone)
            }
        },
        '测试登录成功'
    )
}

// 发送手机短信验证码（基于 Redis：5分钟有效、60秒冷却、每日上限10次）
const sendSmsCode = async (req, res, next) => {
    try {
        const { phone } = req.body || {}
        const phoneStr = String(phone || '').trim()
        if (!phoneStr || !/^1[3-9]\d{9}$/.test(phoneStr)) {
            return fail(res, 400, '请输入正确的手机号')
        }

        const cooldownKey = `sms:cooldown:${phoneStr}`
        const dailyKey = `sms:daily:${phoneStr}:${getTodayString()}`
        const codeKey = `sms:code:${phoneStr}`
        const failKey = `sms:fail:${phoneStr}`

        // 1. 原子抢占 60 秒冷却锁（NX：不存在才写入成功，防止并发穿透）
        const locked = await redis.set(cooldownKey, '1', 'EX', 60, 'NX')
        if (!locked) {
            return fail(res, 429, '发送过于频繁，请 60 秒后再试')
        }

        // 2. 检查今日发送次数上限（每日最多 10 次）
        const dailyCount = Number(await redis.get(dailyKey) || 0)
        if (dailyCount >= 10) {
            await redis.del(cooldownKey)
            return fail(res, 429, '今日验证码发送次数已达上限')
        }

        // 3. 校验阿里云短信配置并生成 6 位加密级随机数字验证码
        const {
            ALIYUN_ACCESS_KEY_ID,
            ALIYUN_SECRET_ACCESS_KEY,
            ALIYUN_SMS_SIGN_NAME,
            ALIYUN_SMS_TEMPLATE_CODE
        } = process.env

        if (!ALIYUN_ACCESS_KEY_ID || !ALIYUN_SECRET_ACCESS_KEY || !ALIYUN_SMS_SIGN_NAME || !ALIYUN_SMS_TEMPLATE_CODE) {
            await redis.del(cooldownKey)
            return fail(res, 500, '服务端阿里云短信配置缺失')
        }

        const code = crypto.randomInt(100000, 1000000).toString()
        const sms = new SMS({
            accessKeyId: ALIYUN_ACCESS_KEY_ID,
            secretAccessKey: ALIYUN_SECRET_ACCESS_KEY
        })

        let result
        try {
            result = await sms.sendSMS({
                PhoneNumbers: phoneStr,
                SignName: ALIYUN_SMS_SIGN_NAME,
                TemplateCode: ALIYUN_SMS_TEMPLATE_CODE,
                TemplateParam: JSON.stringify({ code })
            })
        } catch (smsErr) {
            await redis.del(cooldownKey)
            throw smsErr
        }

        if (result.Code !== 'OK') {
            await redis.del(cooldownKey)
            return fail(res, 500, result.Message || '验证码发送失败')
        }

        // 4. 写入 Redis：验证码（5分钟）+ 清零失败计数 + 今日次数+1
        await redis.set(codeKey, code, 'EX', 300)
        await redis.del(failKey)
        const newCount = await redis.incr(dailyKey)
        if (newCount === 1) {
            await redis.expire(dailyKey, 86400)
        }

        return success(res, { phone: phoneStr, expiresIn: 300 }, '验证码发送成功')
    } catch (error) {
        next(error)
    }
}

// 校验手机短信验证码并登录
const verifySmsCode = async (req, res, next) => {
    try {
        const { phone, code } = req.body || {}
        const phoneStr = String(phone || '').trim()
        const codeStr = String(code || '').trim()

        if (!phoneStr || !codeStr) {
            return fail(res, 400, '手机号和验证码不能为空')
        }

        const codeKey = `sms:code:${phoneStr}`
        const failKey = `sms:fail:${phoneStr}`

        // 1. 从 Redis 获取验证码
        const savedCode = await redis.get(codeKey)
        if (!savedCode) {
            return fail(res, 400, '验证码已过期或未发送，请重新获取')
        }

        // 2. 校验验证码：连续输错 5 次立即作废
        if (savedCode !== codeStr) {
            const failCount = await redis.incr(failKey)
            if (failCount === 1) {
                await redis.expire(failKey, 300)
            }
            if (failCount >= 5) {
                await redis.del(codeKey, failKey)
                return fail(res, 400, '验证码连续输错 5 次已失效，请重新获取')
            }
            return fail(res, 400, `验证码错误，还剩 ${5 - failCount} 次机会`)
        }

        // 3. 验证通过后原子删除验证码（单独统计 codeKey 删行数量，防止并发请求重复消费）
        const deletedCount = await redis.del(codeKey)
        await redis.del(failKey)
        if (deletedCount !== 1) {
            return fail(res, 400, '验证码已失效，请重新获取')
        }

        // 判断新老用户（按 phone_hash 查重）
        const phoneHash = hashPhoneNumber(phoneStr)
        const [rows] = await pool.query('SELECT * FROM users WHERE phone_hash = ?', [phoneHash])
        let userInfo = rows[0]

        if (!userInfo) {
            const defaultNickname = `铲屎官${phoneStr.slice(-4)}`
            const defaultAvatar = '/images/default-avatar.png'
            await pool.query(
                'INSERT INTO users (nickname, avatar, phone, phone_hash) VALUES (?, ?, ?, ?)',
                [defaultNickname, defaultAvatar, encryptPhoneNumber(phoneStr), phoneHash]
            )
            const [newRows] = await pool.query('SELECT * FROM users WHERE phone_hash = ?', [phoneHash])
            userInfo = newRows[0]
        }

        // 签发双 Token
        const { accessToken, refreshToken } = await issueTokens(userInfo.user_id)

        return success(
            res,
            {
                user: {
                    user_id: userInfo.user_id,
                    username: userInfo.nickname,
                    nickname: userInfo.nickname,
                    avatar: userInfo.avatar,
                    phone: decryptPhoneNumber(userInfo.phone)
                },
                accessToken,
                refreshToken
            },
            '登录成功'
        )
    } catch (error) {
        next(error)
    }
}

// 使用 refreshToken 换取新的 accessToken
const refresh = async (req, res) => {
    const { refreshToken } = req.body || {}
    let decoded
    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET)
    } catch (err) {
        return fail(res, 401, 'refreshToken 无效或已过期，请重新登录')
    }

    if (decoded.type !== 'refresh' || !decoded.jti) {
        return fail(res, 401, '无效的 refreshToken')
    }

    // 查 Redis 确认该 refreshToken 未被退出/注销
    const storedUserId = await redis.get(`auth:refresh:${decoded.jti}`)
    if (!storedUserId || storedUserId !== String(decoded.user_id)) {
        return fail(res, 401, '登录状态已失效，请重新登录')
    }

    // 签发新的 accessToken
    const accessToken = jwt.sign(
        { user_id: decoded.user_id, type: 'access' },
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
    )

    return success(res, { accessToken }, '刷新成功')
}

// 退出登录：删除 Redis 中的 refreshToken 记录，使其立即失效
const logout = async (req, res) => {
    const { refreshToken } = req.body || {}
    let decoded = null
    try {
        decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET)
    } catch (err) {
        // 即使 refreshToken 已过期或无效，退出登录也按成功处理
    }

    // 把 redis.del 放在 try/catch 外面，避免 Redis 异常被静默吞掉
    if (decoded && decoded.type === 'refresh' && decoded.jti) {
        await redis.del(`auth:refresh:${decoded.jti}`)
    }

    return success(res, null, '退出登录成功')
}

// 更新当前登录用户昵称和头像
const updateProfile = async (req, res) => {
    const userId = req.user.user_id
    const { nickname, avatar } = req.body || {}

    const fields = []
    const params = []
    if (nickname !== undefined) {
        fields.push('nickname = ?')
        params.push(nickname)
    }
    if (avatar !== undefined) {
        fields.push('avatar = ?')
        params.push(avatar)
    }

    params.push(userId)
    await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`, params)

    const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [userId])
    const userInfo = rows[0]
    if (!userInfo) {
        return fail(res, 404, '用户不存在')
    }

    return success(
        res,
        {
            user: {
                user_id: userInfo.user_id,
                username: userInfo.nickname,
                nickname: userInfo.nickname,
                avatar: userInfo.avatar,
                phone: decryptPhoneNumber(userInfo.phone)
            }
        },
        '修改资料成功'
    )
}

/**
 * 通过文件头魔数（Magic Bytes）识别真实图片格式，防止伪造扩展名或非图片内容上传
 */
const detectImageExtension = (buffer) => {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
        return 'png'
    }
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpg'
    }
    const header6 = buffer.subarray(0, 6).toString('ascii')
    if (header6 === 'GIF87a' || header6 === 'GIF89a') {
        return 'gif'
    }
    if (
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return 'webp'
    }
    return null
}

// 上传用户头像图片（Base64 DataURL 写入静态目录并返回可访问 URL）
const uploadAvatar = async (req, res) => {
    const userId = req.user.user_id
    const { dataUrl } = req.body || {}

    const match = String(dataUrl).match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/)
    if (!match) {
        return fail(res, 400, '仅支持 PNG/JPG/WEBP/GIF 图片格式')
    }

    const buffer = Buffer.from(match[2], 'base64')
    if (!buffer.length || buffer.length > 2 * 1024 * 1024) {
        return fail(res, 400, '头像图片大小不能超过 2MB')
    }

    const realExt = detectImageExtension(buffer)
    if (!realExt) {
        return fail(res, 400, '文件内容不是有效的 PNG/JPG/WEBP/GIF 图片')
    }

    const avatarsDir = path.join(__dirname, '../../public/images/avatars')
    await fs.mkdir(avatarsDir, { recursive: true })
    const filename = `avatar_${userId}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${realExt}`
    await fs.writeFile(path.join(avatarsDir, filename), buffer)

    return success(res, { url: `/images/avatars/${filename}` }, '上传成功')
}

module.exports = {
    testLogin,
    sendSmsCode,
    verifySmsCode,
    refresh,
    logout,
    updateProfile,
    uploadAvatar
}