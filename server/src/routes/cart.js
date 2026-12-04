const express = require('express')
const {authenticateToken} = require('../middleware/authenticateToken')
const validate = require('../middleware/validate')
const {
    getSpecSchema,
    addToCartSchema,
    updateCartCountSchema,
    deleteCartSchema
} = require('../validators/cartValidator')
const {getCartProducts,getSpec,addToCart,deleteProducts,updateCartCount} = require('../controllers/cartController')

// 创建路由实例
const router = express.Router()

// 根据商品id获取商品规格（公开接口）
router.get('/spec', validate(getSpecSchema), getSpec)

// 以下购物车操作需要登录鉴权
router.use(authenticateToken)

// 根据用户id获取购物车
router.get('/', getCartProducts)

// 商品加入购物车接口
router.post('/', validate(addToCartSchema), addToCart)

// 修改购物车商品数量
router.put('/:cart_id', validate(updateCartCountSchema), updateCartCount)

// 从购物车中删除商品
router.delete('/:cart_id', validate(deleteCartSchema), deleteProducts)

module.exports = router