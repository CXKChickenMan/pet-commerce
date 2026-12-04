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
 * 发起微信 JSAPI 预支付下单
 */
const createJsapiPayment = async ({ orderNo, totalAmountCents, description, openid, clientIp }) => {
    if (!openid) {
        throw new BizError(400, '当前账号未绑定微信，无法使用微信支付')
    }

    const params = {
        appid: process.env.WECHAT_APPID,
        description: String(description || `订单 ${orderNo}`).slice(0, 127),
        out_trade_no: orderNo,
        notify_url: process.env.WECHAT_NOTIFY_URL,
        amount: {
            total: totalAmountCents,
            currency: 'CNY'
        },
        payer: {
            openid
        },
        scene_info: {
            payer_client_ip: clientIp
        }
    }

    const wechatPay = getWechatPay()
    const result = await wechatPay.transactions_jsapi(params)

    // 严禁把 SDK 的原始 errRaw（可能含商户签名请求头）返回给前端；同时拦截网络超时等无 status 仅返回 errRaw 的失败场景
    const payParams = result?.data || result
    const hasValidPayParams = payParams && typeof payParams === 'object' && !payParams.errRaw && !payParams.error && (payParams.package || payParams.prepay_id || payParams.paySign)
    if (!result || (result.status && result.status >= 400) || result.error || result.errRaw || !hasValidPayParams) {
        logger.error('微信预支付下单失败', {
            orderNo,
            status: result?.status,
            message: result?.message || result?.error?.message
        })
        throw new BizError(502, '微信预支付下单失败，请稍后重试')
    }

    return {
        order_no: orderNo,
        payParams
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
    createJsapiPayment,
    verifyAndDecryptCallback
}
