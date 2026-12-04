const express = require('express')
const {getBannerImages,getPartImages,getMerchants} = require('../controllers/homeController')
const validate = require('../middleware/validate')
const { getMerchantsSchema } = require('../validators/homeValidator')

// 创建路由实例
const router = express.Router()

// banner接口获取图片
router.get('/banner',getBannerImages)

// part接口获取图片
router.get('/part',getPartImages)

// merchants接口获取商家列表
router.get('/merchants', validate(getMerchantsSchema), getMerchants)

module.exports = router