const fs = require('fs')
const path = require('path')
const WxPay = require('wechatpay-node-v3')
const BizError = require('../utils/BizError')

// 证书路径（统一放在 server/certificate/ 目录下，切记加入 .gitignore）
const CERT_DIR = path.join(__dirname, '../../certificate')
const PUBLIC_KEY_PATH = path.join(CERT_DIR, 'apiclient_cert.pem')
const PRIVATE_KEY_PATH = path.join(CERT_DIR, 'apiclient_key.pem')

let wechatPayInstance = null

/**
 * 获取微信支付 SDK 实例（懒加载）
 */
const getWechatPay = () => {
    if (wechatPayInstance) {
        return wechatPayInstance
    }

    const { WECHAT_APPID, WECHAT_MCHID, WECHAT_API_V3_KEY } = process.env
    if (!WECHAT_APPID || !WECHAT_MCHID) {
        throw new BizError(500, '缺少微信支付环境变量配置（WECHAT_APPID / WECHAT_MCHID）')
    }

    if (!fs.existsSync(PUBLIC_KEY_PATH) || !fs.existsSync(PRIVATE_KEY_PATH)) {
        throw new BizError(500, '未找到微信支付证书文件（certificate/apiclient_cert.pem 或 apiclient_key.pem）')
    }

    wechatPayInstance = new WxPay({
        appid: WECHAT_APPID,
        mchid: WECHAT_MCHID,
        publicKey: fs.readFileSync(PUBLIC_KEY_PATH),
        privateKey: fs.readFileSync(PRIVATE_KEY_PATH),
        key: WECHAT_API_V3_KEY
    })

    return wechatPayInstance
}

module.exports = {
    getWechatPay
}
