const Joi = require('joi')

// 微信小程序登录校验
const userLoginSchema = {
    body: Joi.object({
        loginCode: Joi.string().trim().required().messages({
            'any.required': '缺少 loginCode 参数',
            'string.empty': '缺少 loginCode 参数'
        }),
        phoneCode: Joi.string().trim().allow('').optional()
    })
}

// 发送手机短信验证码校验
const sendSmsCodeSchema = {
    body: Joi.object({
        phone: Joi.string().trim().pattern(/^1[3-9]\d{9}$/).required().messages({
            'any.required': '请输入正确的手机号',
            'string.empty': '请输入正确的手机号',
            'string.pattern.base': '请输入正确的手机号'
        })
    })
}

// 校验短信验证码并登录
const verifySmsCodeSchema = {
    body: Joi.object({
        phone: Joi.string().trim().pattern(/^1[3-9]\d{9}$/).required().messages({
            'any.required': '手机号和验证码不能为空',
            'string.empty': '手机号和验证码不能为空',
            'string.pattern.base': '请输入正确的手机号'
        }),
        code: Joi.string().trim().length(6).required().messages({
            'any.required': '手机号和验证码不能为空',
            'string.empty': '手机号和验证码不能为空',
            'string.length': '验证码必须为 6 位'
        })
    })
}

// 刷新 Token / 退出登录校验
const refreshTokenSchema = {
    body: Joi.object({
        refreshToken: Joi.string().trim().required().messages({
            'any.required': '缺少 refreshToken 参数',
            'string.empty': '缺少 refreshToken 参数'
        })
    })
}

module.exports = {
    userLoginSchema,
    sendSmsCodeSchema,
    verifySmsCodeSchema,
    refreshTokenSchema
}
