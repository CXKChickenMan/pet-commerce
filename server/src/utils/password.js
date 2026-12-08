const crypto = require('crypto')
const { promisify } = require('util')

const scryptAsync = promisify(crypto.scrypt)
const KEY_LENGTH = 64

/**
 * 使用 Node 原生 scrypt 对明文密码进行随机加盐哈希
 * 存储格式：<32位十六进制盐>:<128位十六进制哈希值>
 */
const hashPassword = async (plainPassword) => {
    const salt = crypto.randomBytes(16).toString('hex')
    const derivedKey = await scryptAsync(String(plainPassword), salt, KEY_LENGTH)
    return `${salt}:${derivedKey.toString('hex')}`
}

/**
 * 校验明文密码与数据库中保存的加盐哈希是否一致（使用常量时间比对防止计时攻击）
 */
const verifyPassword = async (plainPassword, storedHash) => {
    if (!plainPassword || !storedHash || typeof storedHash !== 'string') {
        return false
    }
    const parts = storedHash.split(':')
    if (parts.length !== 2) {
        return false
    }
    const [salt, expectedHex] = parts
    if (!salt || !expectedHex) {
        return false
    }
    const derivedKey = await scryptAsync(String(plainPassword), salt, KEY_LENGTH)
    const expectedBuf = Buffer.from(expectedHex, 'hex')
    if (derivedKey.length !== expectedBuf.length) {
        return false
    }
    return crypto.timingSafeEqual(derivedKey, expectedBuf)
}

module.exports = {
    hashPassword,
    verifyPassword
}
