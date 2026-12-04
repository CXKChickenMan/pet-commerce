const express = require('express')
const router = express.Router()
const {
    createPayment,
    paymentCallback
} = require('../controllers/paymentController')
const { authenticateToken } = require('../middleware/authenticateToken')
const validate = require('../middleware/validate')
const { orderNoBodySchema } = require('../validators/paymentValidator')

// 1. 发起微信 JSAPI 预支付（只传 order_no，由后端查订单金额）
router.post('/create', authenticateToken, validate(orderNoBodySchema), createPayment)

// 2. 微信支付异步回调（由微信服务器直接调用，走微信 v3 验签而非 JWT 鉴权）
router.post('/callback', paymentCallback)

module.exports = router
