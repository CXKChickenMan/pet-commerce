const express = require('express')
const { testLogin, sendSmsCode, verifySmsCode, register, passwordLogin, setPassword, refresh, logout, updateProfile, uploadAvatar } = require('../controllers/authController')
const validate = require('../middleware/validate')
const { authenticateToken } = require('../middleware/authenticateToken')
const { smsRateLimiter, authRateLimiter } = require('../middleware/rateLimit')
const {
    sendSmsCodeSchema,
    verifySmsCodeSchema,
    registerSchema,
    passwordLoginSchema,
    setPasswordSchema,
    refreshTokenSchema,
    updateProfileSchema,
    uploadAvatarSchema
} = require('../validators/authValidator')

// 创建路由实例
const router = express.Router()

// 发送手机短信验证码
router.post('/sendSmsCode', smsRateLimiter, validate(sendSmsCodeSchema), sendSmsCode)

// 校验手机短信验证码并登录
router.post('/verifySmsCode', authRateLimiter, validate(verifySmsCodeSchema), verifySmsCode)

// 手机号 + 短信验证码注册或设置密码
router.post('/register', authRateLimiter, validate(registerSchema), register)

// 手机号 + 密码登录
router.post('/password-login', authRateLimiter, validate(passwordLoginSchema), passwordLogin)

// 刷新 accessToken
router.post('/refresh', validate(refreshTokenSchema), refresh)

// 退出登录（吊销 refreshToken）
router.post('/logout', validate(refreshTokenSchema), logout)

// 本地测试登录（跳过微信，直接拿真实 JWT）
router.post('/test-login', testLogin)

// 更新个人资料（昵称、头像）
router.put('/profile', authenticateToken, validate(updateProfileSchema), updateProfile)

// 已登录用户设置/修改登录密码
router.put('/password', authenticateToken, validate(setPasswordSchema), setPassword)

// 上传个人头像图片
router.post('/avatar', authenticateToken, validate(uploadAvatarSchema), uploadAvatar)

module.exports = router