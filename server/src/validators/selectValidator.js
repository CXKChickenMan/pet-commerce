const Joi = require('joi')

// 按分类获取商品列表校验
const getProductsSchema = {
    query: Joi.object({
        category_id: Joi.number().integer().min(1).optional().messages({
            'number.base': 'category_id 必须为正整数',
            'number.integer': 'category_id 必须为正整数',
            'number.min': 'category_id 必须为正整数'
        }),
        keyword: Joi.string().trim().max(50).allow('').optional(),
        page: Joi.number().integer().min(1).default(1),
        pageSize: Joi.number().integer().min(1).max(50).default(10)
    })
}

// 获取商品详情图校验
const getDetailSchema = {
    query: Joi.object({
        product_id: Joi.number().integer().min(1).required().messages({
            'any.required': '缺少 product_id 参数',
            'number.base': 'product_id 必须为正整数',
            'number.integer': 'product_id 必须为正整数',
            'number.min': 'product_id 必须为正整数'
        })
    })
}

module.exports = {
    getProductsSchema,
    getDetailSchema
}
