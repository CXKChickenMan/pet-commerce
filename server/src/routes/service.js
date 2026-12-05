const express = require('express')
const { getMerchantServices } = require('../controllers/serviceController')
const validate = require('../middleware/validate')
const { getMerchantServicesSchema } = require('../validators/serviceValidator')

// 创建路由实例
const router = express.Router()

// 根据商家id获取商家服务列表
router.get('/merchantService', validate(getMerchantServicesSchema), getMerchantServices)

module.exports = router
