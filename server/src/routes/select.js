const express = require('express')
const {getCategories,getProducts,getDetail} = require('../controllers/selectController')
const validate = require('../middleware/validate')
const { getProductsSchema, getDetailSchema } = require('../validators/selectValidator')

// 创建路由实例
const router = express.Router()

// 获取商品分类
router.get('/category',getCategories)

// 根据商品分类获取商品列表
router.get('/products', validate(getProductsSchema), getProducts)

// 获取商品详情图
router.get('/detail', validate(getDetailSchema), getDetail)

module.exports = router