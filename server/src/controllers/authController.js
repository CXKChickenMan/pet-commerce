const crypto = require('crypto')
const pool = require('../config/db')
const redis = require('../config/redis')
const axios = require('axios')
const jwt = require('jsonwebtoken')
const SMS = require('@alicloud/sms-sdk')
const {encryptPhoneNumber,decryptPhoneNumber,hashPhoneNumber} = require('../utils/phonenumber')
const { success, fail } = require('../utils/response')
const BizError = require('../utils/BizError')
const logger = require('../utils/logger')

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

// 获取用户openid
const getOpenId = async (loginCode,appid,secret) => {
    const url = 'https://api.weixin.qq.com/sns/jscode2session'
    const wxRes = await axios.get(url,{
        params:{
            appid,
            secret,
            js_code:loginCode,
            grant_type:'authorization_code'
        },
        timeout: 5000
    })
    const openid = wxRes.data.openid
    if(!openid){
        throw new BizError(400, wxRes.data.errmsg || "获取 openid 失败")
    }
    return openid
}

// 获取access_token
const accessToken = async (appid,secret) => {
    const url = 'https://api.weixin.qq.com/cgi-bin/token'
    const accessTokenRes = await axios.get(url,{
        params:{
            appid,
            secret,
            grant_type:'client_credential'
        },
        timeout: 5000
    })
    // 
    const { access_token, expires_in } = accessTokenRes.data
    if(!access_token){
        throw new BizError(500, "获取 access_token 失败")
    }
    return access_token
}

// 获取用户手机号
const getPhoneNumber = async (phoneCode,appid,openid,secret) => {
    if(!phoneCode){
        throw new BizError(400, "缺少 phoneCode 参数")
    }
    // 获取access_token和有效凭证
    const access_token = await accessToken(appid,secret)

    // 获取手机号
    const getPhoneNumberUrl = 'https://api.weixin.qq.com/wxa/business/getuserphonenumber'
    const phoneNumberRes = await axios({
        method:'POST',
        url: getPhoneNumberUrl,
        params:{
            access_token
        },
        data:{
            code:phoneCode,
            openid
        },
        timeout: 5000
    })
    const phoneNumber = phoneNumberRes.data.phone_info?.phoneNumber
    // 获取手机号失败
    if(!phoneNumber){
        throw new BizError(400, phoneNumberRes.data.errmsg || '获取手机号失败')
    }
    return phoneNumber
}

// 用户登录接口
const userLogin = async (req, res) => {
    const { loginCode, phoneCode } = req.body || {}
    const appid = process.env.WX_APPID
    const secret = process.env.WX_SECRET
    if (!loginCode) {
        return fail(res, 400, '缺少 loginCode 参数')
    }
    if (!appid || !secret) {
        return fail(res, 500, '服务端微信配置缺失')
    }

    // 获取用户 openid
    const openid = await getOpenId(loginCode,appid,secret)

    // 根据 openid 查询数据库判断用户是否已创建
    const [rows] = await pool.query('SELECT * FROM users WHERE openid = ?', [openid])
    let userInfo = rows[0]

    // 判断是否为新用户
    if(rows.length > 0){
        console.log('老用户登录')
    }else{
        // 新用户登录需要获取手机号
        const phoneNumber = await getPhoneNumber(phoneCode,appid,openid,secret)
        const phoneHash = hashPhoneNumber(phoneNumber)

        // 先按 phone_hash 查重：若此前通过短信注册过（openid 为空），则合并绑定 openid，避免重复建号
        const [phoneRows] = await pool.query('SELECT * FROM users WHERE phone_hash = ?', [phoneHash])
        if (phoneRows.length > 0) {
            userInfo = phoneRows[0]
            if (userInfo.openid && userInfo.openid !== openid) {
                return fail(res, 409, '该手机号已绑定其他微信账号')
            }
            await pool.query('UPDATE users SET openid = ? WHERE user_id = ?', [openid, userInfo.user_id])
            userInfo.openid = openid
        } else {
            // 数据库创建新用户信息（phone 存 AES 密文，phone_hash 存固定指纹）
            await pool.query(
                'INSERT INTO users (openid, phone, phone_hash) VALUES (?, ?, ?)',
                [openid, encryptPhoneNumber(phoneNumber), phoneHash]
            )
            const [newUserInfo] = await pool.query('SELECT * FROM users WHERE phone_hash = ?', [phoneHash])
            userInfo = newUserInfo[0]
        }
    }

    // 签发双 Token
    const { accessToken, refreshToken } = await issueTokens(userInfo.user_id)

    return success(
        res,
        {
            user: {
                user_id: userInfo.user_id,
                username: userInfo.nickname,
                avatar: userInfo.avatar,
                openid: userInfo.openid,
                phone: decryptPhoneNumber(userInfo.phone)
            },
            accessToken,
            refreshToken
        },
        '登录成功'
    )
}

// 仅本地开发测试用：跳过微信，直接用数据库里的测试用户签发真实 JWT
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
                ...userInfo,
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

        // 3. 验证通过后立即作废，防止重复使用
        await redis.del(codeKey, failKey)

        // 判断新老用户（统一按 phone_hash 查重，与微信登录共享同一账号）
        const phoneHash = hashPhoneNumber(phoneStr)
        const [rows] = await pool.query('SELECT * FROM users WHERE phone_hash = ?', [phoneHash])
        let userInfo = rows[0]

        if (!userInfo) {
            await pool.query(
                'INSERT INTO users (openid, phone, phone_hash) VALUES (?, ?, ?)',
                ['', encryptPhoneNumber(phoneStr), phoneHash]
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
                    avatar: userInfo.avatar,
                    openid: userInfo.openid,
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

module.exports = {
    userLogin,
    testLogin,
    sendSmsCode,
    verifySmsCode,
    refresh,
    logout
}