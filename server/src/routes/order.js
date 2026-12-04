const express = require('express')
const { authenticateToken } = require('../middleware/authenticateToken')
const validate = require('../middleware/validate')
const {
    createOrderSchema,
    getOrderListSchema,
    orderNoParamsSchema
} = require('../validators/orderValidator')
const {
    createOrder,
    getOrderList,
    getOrderDetail,
    cancelOrder
} = require('../controllers/orderController')

const router = express.Router()

// 所有订单接口均需要登录鉴权
router.use(authenticateToken)

// 创建订单
router.post('/', validate(createOrderSchema), createOrder)

// 获取我的订单列表
router.get('/', validate(getOrderListSchema), getOrderList)

// 获取单笔订单详情
router.get('/:order_no', validate(orderNoParamsSchema), getOrderDetail)

// 取消待支付订单
router.put('/:order_no/cancel', validate(orderNoParamsSchema), cancelOrder)

module.exports = router
