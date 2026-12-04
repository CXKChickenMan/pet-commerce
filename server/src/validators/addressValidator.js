const Joi = require('joi')

// 地址路径参数 id 校验
const addressIdParams = Joi.object({
    id: Joi.number().integer().min(1).required().messages({
        'any.required': '缺少地址 id',
        'number.base': '地址 id 必须为正整数',
        'number.integer': '地址 id 必须为正整数',
        'number.min': '地址 id 必须为正整数'
    })
})

// 新增与修改共用的地址表单 body 校验（长度限制与 orders 快照字段对齐，防止下单拼接超长）
const addressBody = Joi.object({
    name: Joi.string().trim().max(50).required().messages({
        'any.required': '请填写收货人姓名',
        'string.empty': '请填写收货人姓名',
        'string.max': '收货人姓名不能超过 50 个字符'
    }),
    phone: Joi.string().trim().pattern(/^1[3-9]\d{9}$/).required().messages({
        'any.required': '请填写联系电话',
        'string.empty': '请填写联系电话',
        'string.pattern.base': '联系电话格式不正确'
    }),
    province: Joi.string().trim().max(30).required().messages({
        'any.required': '请选择省份',
        'string.empty': '请选择省份',
        'string.max': '省份名称不能超过 30 个字符'
    }),
    city: Joi.string().trim().max(30).required().messages({
        'any.required': '请选择城市',
        'string.empty': '请选择城市',
        'string.max': '城市名称不能超过 30 个字符'
    }),
    district: Joi.string().trim().max(30).required().messages({
        'any.required': '请选择区域',
        'string.empty': '请选择区域',
        'string.max': '区域名称不能超过 30 个字符'
    }),
    detail: Joi.string().trim().max(150).required().messages({
        'any.required': '请填写详细地址',
        'string.empty': '请填写详细地址',
        'string.max': '详细地址不能超过 150 个字符'
    }),
    is_default: Joi.number().valid(0, 1).default(0).messages({
        'any.only': 'is_default 仅支持 0 或 1'
    })
})

const addAddressSchema = {
    body: addressBody
}

const updateAddressSchema = {
    params: addressIdParams,
    body: addressBody
}

const deleteAddressSchema = {
    params: addressIdParams
}

module.exports = {
    addAddressSchema,
    updateAddressSchema,
    deleteAddressSchema
}
