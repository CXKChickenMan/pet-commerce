const Joi = require('joi')

// 发起支付参数校验（只接收订单号，金额一律由后端查库决定）
const orderNoBodySchema = {
    body: Joi.object({
        order_no: Joi.string().trim().min(6).max(32).required().messages({
            'any.required': '缺少订单号 order_no',
            'string.empty': '缺少订单号 order_no'
        })
    })
}

module.exports = {
    orderNoBodySchema
}
