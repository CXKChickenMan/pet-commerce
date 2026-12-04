const express = require('express')
const { userLogin, testLogin, sendSmsCode, verifySmsCode, refresh, logout } = require('../controllers/authController')
const validate = require('../middleware/validate')
const { smsRateLimiter, authRateLimiter } = require('../middleware/rateLimit')
const {
    userLoginSchema,
    sendSmsCodeSchema,
    verifySmsCodeSchema,
    refreshTokenSchema
} = require('../validators/authValidator')

// 创建路由实例
const router = express.Router()

// 用户登录
router.post('/login', authRateLimiter, validate(userLoginSchema), userLogin)

// 发送手机短信验证码
router.post('/sendSmsCode', smsRateLimiter, validate(sendSmsCodeSchema), sendSmsCode)

// 校验手机短信验证码并登录
router.post('/verifySmsCode', authRateLimiter, validate(verifySmsCodeSchema), verifySmsCode)

// 刷新 accessToken
router.post('/refresh', validate(refreshTokenSchema), refresh)

// 退出登录（吊销 refreshToken）
router.post('/logout', validate(refreshTokenSchema), logout)

// 本地测试登录（跳过微信，直接拿真实 JWT）
router.post('/test-login', testLogin)

module.exports = router