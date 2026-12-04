const Joi = require('joi')

// 路径参数 cart_id 校验
const cartIdParams = Joi.object({
    cart_id: Joi.number().integer().min(1).required().messages({
        'any.required': '缺少 cart_id 参数',
        'number.base': 'cart_id 必须为正整数',
        'number.integer': 'cart_id 必须为正整数',
        'number.min': 'cart_id 必须为正整数'
    })
})

// 获取商品规格校验
const getSpecSchema = {
    query: Joi.object({
        product_id: Joi.number().integer().min(1).required().messages({
            'any.required': '缺少 product_id 参数',
            'number.base': 'product_id 必须为正整数',
            'number.integer': 'product_id 必须为正整数',
            'number.min': 'product_id 必须为正整数'
        })
    })
}

// 加入购物车校验（服务端统一查库算价，前端只需传 product_id / spec_ids / count）
const addToCartSchema = {
    body: Joi.object({
        product_id: Joi.number().integer().min(1).required().messages({
            'any.required': '缺少商品 product_id',
            'number.base': 'product_id 必须为正整数',
            'number.integer': 'product_id 必须为正整数',
            'number.min': 'product_id 必须为正整数'
        }),
        spec_ids: Joi.alternatives()
            .try(
                Joi.array().items(Joi.number().integer().min(1)),
                Joi.string().allow('')
            )
            .default([]),
        count: Joi.number().integer().min(1).max(99).required().messages({
            'any.required': '缺少商品数量',
            'number.base': '商品数量必须为正整数',
            'number.integer': '商品数量必须为正整数',
            'number.min': '商品数量至少为 1',
            'number.max': '单次加购数量不能超过 99'
        })
    })
}

// 修改购物车数量校验（允许 <= 0 以触发移除逻辑，上限 99）
const updateCartCountSchema = {
    params: cartIdParams,
    body: Joi.object({
        count: Joi.number().integer().max(99).required().messages({
            'any.required': '请传入有效的商品数量',
            'number.base': '请传入有效的商品数量',
            'number.integer': '商品数量必须为整数',
            'number.max': '商品数量不能超过 99'
        })
    })
}

// 删除购物车项校验
const deleteCartSchema = {
    params: cartIdParams
}

module.exports = {
    getSpecSchema,
    addToCartSchema,
    updateCartCountSchema,
    deleteCartSchema
}
