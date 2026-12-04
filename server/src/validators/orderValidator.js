const Joi = require('joi')

// 路径参数 order_no 校验
const orderNoParamsSchema = {
    params: Joi.object({
        order_no: Joi.string().trim().min(6).max(32).required().messages({
            'any.required': '缺少订单号 order_no',
            'string.empty': '缺少订单号 order_no'
        })
    })
}

// 创建订单校验：address_id 必填，且 cart_ids（购物车下单）与 item（立即购买）二选一
const createOrderSchema = {
    body: Joi.object({
        address_id: Joi.number().integer().min(1).required().messages({
            'any.required': '请选择收货地址',
            'number.base': '收货地址 ID 必须为正整数',
            'number.integer': '收货地址 ID 必须为正整数',
            'number.min': '收货地址 ID 必须为正整数'
        }),
        cart_ids: Joi.array().items(Joi.number().integer().min(1)).min(1),
        item: Joi.object({
            product_id: Joi.number().integer().min(1).required(),
            spec_ids: Joi.alternatives()
                .try(
                    Joi.array().items(Joi.number().integer().min(1)),
                    Joi.string().allow('')
                )
                .default([]),
            quantity: Joi.number().integer().min(1).max(99).required()
        })
    })
        .xor('cart_ids', 'item')
        .messages({
            'object.missing': '请传入 cart_ids 或 item 参数',
            'object.xor': 'cart_ids 和 item 不能同时传入'
        })
}

// 查询订单列表校验
const getOrderListSchema = {
    query: Joi.object({
        status: Joi.string().valid('PENDING', 'PAID', 'CANCELLED', 'CLOSED').optional(),
        page: Joi.number().integer().min(1).default(1),
        pageSize: Joi.number().integer().min(1).max(50).default(10)
    })
}

module.exports = {
    orderNoParamsSchema,
    createOrderSchema,
    getOrderListSchema
}
