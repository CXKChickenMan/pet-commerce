const express = require('express')
const {getBannerImages,getPartImages,getMerchants,getMerchantCities,getRegeo,getAddressTips} = require('../controllers/homeController')
const validate = require('../middleware/validate')
const { getMerchantsSchema, regeoSchema, addressTipsSchema } = require('../validators/homeValidator')

// 创建路由实例
const router = express.Router()

// banner接口获取图片
router.get('/banner',getBannerImages)

// part接口获取图片
router.get('/part',getPartImages)

// merchants接口获取商家列表
router.get('/merchants', validate(getMerchantsSchema), getMerchants)

// cities接口获取已开通城市列表
router.get('/cities', getMerchantCities)

// regeo接口：逆地理编码并转换 WGS-84 至 GCJ-02
router.get('/regeo', validate(regeoSchema), getRegeo)

// tips接口：地点关键词联想
router.get('/tips', validate(addressTipsSchema), getAddressTips)

module.exports = router