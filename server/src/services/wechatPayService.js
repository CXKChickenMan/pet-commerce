const crypto = require('crypto')
const { getWechatPay } = require('../config/wechatPay')
const BizError = require('../utils/BizError')
const logger = require('../utils/logger')

/**
 * 使用 Node 原生 crypto 完成 AEAD_AES_256_GCM 解密与认证标签校验（调用 decipher.final()）
 */
const decryptWechatResource = ({ ciphertext, associated_data = '', nonce }) => {
    const apiV3Key = process.env.WECHAT_API_V3_KEY
    if (!apiV3Key || Buffer.byteLength(apiV3Key, 'utf8') !== 32) {
        throw new BizError(500, '微信 APIv3 密钥配置异常')
    }

    const rawBuf = Buffer.from(ciphertext, 'base64')
    // 微信 GCM 密文末尾 16 字节为认证标签（authTag），前面为真正密文
    const authTag = rawBuf.subarray(rawBuf.length - 16)
    const encryptedData = rawBuf.subarray(0, rawBuf.length - 16)

    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(apiV3Key, 'utf8'), Buffer.from(nonce, 'utf8'))
    if (associated_data) {
        decipher.setAAD(Buffer.from(associated_data, 'utf8'))
    }
    decipher.setAuthTag(authTag)

    // 必须调用 final() 完成 GCM 完整性认证，若密文被篡改这里会直接抛错
    const decrypted = Buffer.concat([decipher.update(encryptedData), decipher.final()]).toString('utf8')
    return JSON.parse(decrypted)
}

/**
 * 将 Date 或时间字符串格式化为微信支付 v3 要求的 RFC 3339 格式
 */
const formatRfc3339 = (dateInput) => {
    if (!dateInput) return undefined
    const date = new Date(dateInput)
    if (Number.isNaN(date.getTime())) return undefined
    const pad = (n) => String(n).padStart(2, '0')
    const offsetMin = -date.getTimezoneOffset()
    const sign = offsetMin >= 0 ? '+' : '-'
    const absMin = Math.abs(offsetMin)
    const tz = `${sign}${pad(Math.floor(absMin / 60))}:${pad(absMin % 60)}`
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${tz}`
}

/**
 * 发起微信 H5 支付下单（适用于手机外部浏览器，不依赖用户 openid）
 */
const createH5Payment = async ({ orderNo, totalAmountCents, description, clientIp, timeExpire }) => {
    const rfcTimeExpire = formatRfc3339(timeExpire)
    const params = {
        appid: process.env.WECHAT_APPID,
        description: String(description || `订单 ${orderNo}`).slice(0, 127),
        out_trade_no: orderNo,
        notify_url: process.env.WECHAT_NOTIFY_URL,
        ...(rfcTimeExpire ? { time_expire: rfcTimeExpire } : {}),
        amount: {
            total: totalAmountCents,
            currency: 'CNY'
        },
        scene_info: {
            payer_client_ip: clientIp,
            h5_info: {
                type: 'Wap'
            }
        }
    }

    const wechatPay = getWechatPay()
    const result = await wechatPay.transactions_h5(params)

    // 严禁把 SDK 的原始 errRaw（可能含商户签名请求头）返回给前端；同时拦截网络超时等无 status 仅返回 errRaw 的失败场景
    const payData = result?.data || result
    const h5Url = payData?.h5_url
    if (!result || (result.status && result.status >= 400) || result.error || result.errRaw || !h5Url) {
        logger.error('微信 H5 预支付下单失败', {
            orderNo,
            status: result?.status,
            message: result?.message || result?.error?.message
        })
        throw new BizError(502, '微信预支付下单失败，请稍后重试')
    }

    return {
        order_no: orderNo,
        h5_url: h5Url
    }
}

/**
 * 校验微信回调签名并解密回调内容
 */
const verifyAndDecryptCallback = async (req) => {
    const timestamp = req.headers['wechatpay-timestamp']
    const nonce = req.headers['wechatpay-nonce']
    const signature = req.headers['wechatpay-signature']
    const serial = req.headers['wechatpay-serial']

    if (!timestamp || !nonce || !signature || !serial || !req.rawBody) {
        throw new BizError(401, '缺少微信回调签名头或原始请求体')
    }

    const wechatPay = getWechatPay()
    const verified = await wechatPay.verifySign({
        timestamp,
        nonce,
        body: req.rawBody.toString('utf8'),
        serial,
        signature
    })

    if (!verified) {
        throw new BizError(401, '微信支付回调签名校验失败')
    }

    const { resource } = req.body || {}
    if (!resource || !resource.ciphertext || !resource.nonce) {
        throw new BizError(400, '微信回调加密数据格式错误')
    }

    return decryptWechatResource(resource)
}

module.exports = {
    createH5Payment,
    verifyAndDecryptCallback
}
