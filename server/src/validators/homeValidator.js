const Joi = require('joi')

// 商家列表多条件筛选与分页校验
const getMerchantsSchema = {
    query: Joi.object({
        page: Joi.number().integer().min(1).default(1).messages({
            'number.base': '页码必须为数字',
            'number.integer': '页码必须为整数',
            'number.min': '页码不能小于 1'
        }),
        merchantName: Joi.string().trim().allow('').optional(),
        keywords: Joi.string().trim().allow('').optional(),
        city: Joi.string().trim().max(50).allow('').optional(),
        lng: Joi.number().min(-180).max(180).allow('').optional(),
        lat: Joi.number().min(-90).max(90).allow('').optional(),
        sortBy: Joi.string().valid('rating', 'rating_asc', 'distance').allow('').optional().messages({
            'any.only': '排序方式仅支持 rating、rating_asc 或 distance'
        })
    })
}

// 逆地理编码坐标校验
const regeoSchema = {
    query: Joi.object({
        lng: Joi.number().min(-180).max(180).required().messages({
            'any.required': '请提供有效经度',
            'number.base': '经度必须为数字'
        }),
        lat: Joi.number().min(-90).max(90).required().messages({
            'any.required': '请提供有效纬度',
            'number.base': '纬度必须为数字'
        })
    })
}

// 地址关键词联想校验
const addressTipsSchema = {
    query: Joi.object({
        keywords: Joi.string().trim().min(1).max(100).required().messages({
            'any.required': '请输入搜索关键词',
            'string.empty': '请输入搜索关键词',
            'string.max': '搜索关键词不能超过 100 个字符'
        }),
        city: Joi.string().trim().max(50).allow('').optional()
    })
}

module.exports = {
    getMerchantsSchema,
    regeoSchema,
    addressTipsSchema
}
