const Joi = require('joi')

// 按商家 id 获取服务列表校验
const getMerchantServicesSchema = {
    query: Joi.object({
        merchant_id: Joi.number().integer().min(1).required().messages({
            'any.required': '缺少 merchant_id 参数',
            'number.base': 'merchant_id 必须为正整数',
            'number.integer': 'merchant_id 必须为正整数',
            'number.min': 'merchant_id 必须为正整数'
        })
    })
}

module.exports = {
    getMerchantServicesSchema
}
