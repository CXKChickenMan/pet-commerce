const crypto = require('crypto')

const IV_LENGTH = 16 // AES-256-CBC 的 IV 固定为 16 字节

// 加密手机号（AES-256-CBC，随机 IV，用于存库与后续解密展示）
function encryptPhoneNumber(phoneNumber) {
    const key = process.env.ENCRYPTION_KEY
    const text = String(phoneNumber)
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv)
    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    return iv.toString('hex') + ':' + encrypted
}

// 解密手机号（兼容空值或未加密的明文，防止意外崩溃）
function decryptPhoneNumber(encryptedText) {
    if (!encryptedText) return ''
    const str = String(encryptedText)
    if (!str.includes(':')) return str

    const key = process.env.ENCRYPTION_KEY
    const textParts = str.split(':')
    const iv = Buffer.from(textParts.shift(), 'hex')
    const encryptedData = textParts.join(':')
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'hex'), iv)
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
}

// 计算手机号固定哈希指纹（HMAC-SHA256，使用独立密钥，专门用于数据库等值查重）
function hashPhoneNumber(phoneNumber) {
    const secret = process.env.PHONE_HASH_SECRET
    return crypto
        .createHmac('sha256', secret)
        .update(String(phoneNumber).trim())
        .digest('hex')
}

module.exports = {
    encryptPhoneNumber,
    decryptPhoneNumber,
    hashPhoneNumber
}
