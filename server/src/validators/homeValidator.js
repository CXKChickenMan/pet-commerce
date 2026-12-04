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
        sortBy: Joi.string().valid('rating', 'rating_asc').allow('').optional().messages({
            'any.only': '排序方式仅支持 rating 或 rating_asc'
        })
    })
}

module.exports = {
    getMerchantsSchema
}
