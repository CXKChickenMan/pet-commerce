const Joi = require('joi')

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

// 更新用户资料（昵称 / 头像）校验
const updateProfileSchema = {
    body: Joi.object({
        nickname: Joi.string().trim().min(1).max(30).optional().messages({
            'string.empty': '昵称不能为空',
            'string.max': '昵称不能超过 30 个字符'
        }),
        avatar: Joi.string().trim().min(1).max(255).optional().messages({
            'string.empty': '头像地址不能为空',
            'string.max': '头像地址长度不能超过 255 个字符'
        })
    })
        .min(1)
        .messages({
            'object.min': '请至少提供昵称或头像中的一项'
        })
}

// 上传头像校验（限制常见图片 Base64 DataURL）
const uploadAvatarSchema = {
    body: Joi.object({
        dataUrl: Joi.string()
            .pattern(/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/)
            .required()
            .messages({
                'any.required': '请提供有效的图片数据',
                'string.empty': '请提供有效的图片数据',
                'string.pattern.base': '仅支持 PNG/JPG/WEBP/GIF 图片格式'
            })
    })
}

// 手机号 + 短信验证码注册/设置密码校验
const registerSchema = {
    body: Joi.object({
        phone: Joi.string().trim().pattern(/^1[3-9]\d{9}$/).required().messages({
            'any.required': '请输入正确的手机号',
            'string.empty': '请输入正确的手机号',
            'string.pattern.base': '请输入正确的手机号'
        }),
        code: Joi.string().trim().length(6).required().messages({
            'any.required': '请输入 6 位验证码',
            'string.empty': '请输入 6 位验证码',
            'string.length': '验证码必须为 6 位'
        }),
        password: Joi.string().min(6).max(20).required().messages({
            'any.required': '请输入密码',
            'string.empty': '请输入密码',
            'string.min': '密码长度不能少于 6 位',
            'string.max': '密码长度不能超过 20 位'
        })
    })
}

// 手机号 + 密码登录校验
const passwordLoginSchema = {
    body: Joi.object({
        phone: Joi.string().trim().pattern(/^1[3-9]\d{9}$/).required().messages({
            'any.required': '请输入正确的手机号',
            'string.empty': '请输入正确的手机号',
            'string.pattern.base': '请输入正确的手机号'
        }),
        password: Joi.string().min(6).max(20).required().messages({
            'any.required': '请输入密码',
            'string.empty': '请输入密码',
            'string.min': '密码长度不能少于 6 位',
            'string.max': '密码长度不能超过 20 位'
        })
    })
}

// 已登录用户设置/修改登录密码校验（需两次输入一致；已有密码时需额外提供原密码）
const setPasswordSchema = {
    body: Joi.object({
        oldPassword: Joi.string().min(6).max(20).allow('').optional().messages({
            'string.min': '原密码长度不能少于 6 位',
            'string.max': '原密码长度不能超过 20 位'
        }),
        password: Joi.string().min(6).max(20).required().messages({
            'any.required': '请输入密码',
            'string.empty': '请输入密码',
            'string.min': '密码长度不能少于 6 位',
            'string.max': '密码长度不能超过 20 位'
        }),
        confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
            'any.required': '请再次确认密码',
            'string.empty': '请再次确认密码',
            'any.only': '两次输入的密码不一致'
        })
    })
}

module.exports = {
    sendSmsCodeSchema,
    verifySmsCodeSchema,
    registerSchema,
    passwordLoginSchema,
    setPasswordSchema,
    refreshTokenSchema,
    updateProfileSchema,
    uploadAvatarSchema
}
