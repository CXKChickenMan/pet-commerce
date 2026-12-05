const pool = require('../config/db')
const { createH5Payment, verifyAndDecryptCallback } = require('../services/wechatPayService')
const { success, fail } = require('../utils/response')
const BizError = require('../utils/BizError')
const logger = require('../utils/logger')

/**
 * 获取干净的客户端 IPv4 地址（兼容代理与 IPv6 映射格式 ::ffff:127.0.0.1）
 */
const getClientIp = (req) => {
    const forwarded = req.headers['x-forwarded-for']
    const rawIp = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.ip) || '127.0.0.1'
    return rawIp.replace(/^::ffff:/, '')
}

/**
 * 幂等落库函数：将订单安全地标记为已支付
 * @param {object} opts
 * @param {string} opts.orderNo - 订单号
 * @param {string} opts.transactionId - 微信支付流水号
 * @param {number} opts.paidAmountCents - 实付金额（分）
 */
const markOrderPaid = async ({ orderNo, transactionId, paidAmountCents }) => {
    // 1. 查询订单当前状态与应付金额
    const [rows] = await pool.query('SELECT * FROM orders WHERE order_no = ?', [orderNo])
    const order = rows[0]
    if (!order) {
        throw new BizError(404, '订单不存在')
    }

    // 2. 严格核对实付金额（分）=== 订单应付金额（分），防止金额篡改
    const expectedAmountCents = Math.round(Number(order.total_amount) * 100)
    if (Number(paidAmountCents) !== expectedAmountCents) {
        logger.error('支付金额与订单金额不一致', {
            orderNo,
            transactionId,
            expectedAmountCents,
            paidAmountCents
        })
        throw new BizError(400, '支付金额与订单金额不一致')
    }

    // 3. 条件更新：仅 PENDING 状态可改为 PAID，保证并发/重复回调下的幂等性
    const [updateRes] = await pool.query(
        `UPDATE orders
         SET status = 'PAID', pay_provider = 'wechat', transaction_id = ?, paid_at = NOW()
         WHERE order_no = ? AND status = 'PENDING'`,
        [transactionId, orderNo]
    )

    if (updateRes.affectedRows === 1) {
        logger.info('订单支付成功', { orderNo, transactionId, total_amount: order.total_amount })
        return { order_no: orderNo, status: 'PAID', transaction_id: transactionId, alreadyPaid: false }
    }

    // 4. affectedRows === 0：说明订单已不是 PENDING，重新查当前状态分情况处理
    const [latestRows] = await pool.query('SELECT status, transaction_id FROM orders WHERE order_no = ?', [orderNo])
    const latest = latestRows[0]

    // 情况 A：本来就已经是 PAID（例如微信重复推送了回调）→ 幂等放行
    if (latest && latest.status === 'PAID') {
        return { order_no: orderNo, status: 'PAID', transaction_id: latest.transaction_id, alreadyPaid: true }
    }

    // 情况 B：订单已取消或超时关闭，但收到付款成功通知（晚到支付）→ 记告警日志，等待退款处理
    logger.error('检测到晚到支付：订单已关闭或取消但收到付款成功通知，需安排退款', {
        orderNo,
        currentStatus: latest?.status,
        transactionId,
        paidAmountCents
    })
    throw new BizError(409, '订单已取消或超时关闭，无法完成支付')
}

/**
 * 1. 发起微信 H5 支付（POST /payment/create）
 * 只接收 { order_no }，金额一律以数据库 orders 表为准
 */
const createPayment = async (req, res) => {
    const userId = req.user.user_id
    const { order_no } = req.body

    // ① 查订单并校验归属、状态与是否过期
    const [rows] = await pool.query(
        'SELECT *, (expires_at <= NOW()) AS is_expired FROM orders WHERE order_no = ? AND user_id = ?',
        [order_no, userId]
    )
    const order = rows[0]
    if (!order) {
        return fail(res, 404, '订单不存在')
    }
    if (order.status !== 'PENDING') {
        return fail(res, 409, `当前订单状态（${order.status}）不可发起支付`)
    }
    if (order.is_expired) {
        return fail(res, 409, '订单已超时过期，请重新下单')
    }

    // ② 金额转分（必须 > 0）
    const totalAmountCents = Math.round(Number(order.total_amount) * 100)
    if (totalAmountCents <= 0) {
        return fail(res, 400, '订单金额异常')
    }

    // ③ 发起微信 H5 下单（传入订单截止时间 time_expire，避免超时后微信侧仍可付款）
    const payResult = await createH5Payment({
        orderNo: order.order_no,
        totalAmountCents,
        description: `溜溜爪商城订单 ${order.order_no}`,
        clientIp: getClientIp(req),
        timeExpire: order.expires_at
    })

    return success(res, payResult, '预支付创建成功')
}

/**
 * 2. 微信支付异步回调通知（POST /payment/callback）
 * 由微信服务器直接调用：验签 → GCM 解密 → 核对金额并幂等落库
 */
const paymentCallback = async (req, res) => {
    try {
        // ① 先校验微信签名 + AEAD_AES_256_GCM 解密（未验签前绝不信任未认证的 event_type）
        const decryptedData = await verifyAndDecryptCallback(req)
        const { event_type } = req.body || {}

        // 非支付成功事件在验签通过后回复 SUCCESS，避免微信重复推送
        if (event_type && event_type !== 'TRANSACTION.SUCCESS') {
            return res.status(200).json({ code: 'SUCCESS', message: '成功' })
        }

        const { out_trade_no, transaction_id, trade_state, amount, appid, mchid } = decryptedData

        // ② 核对回调归属的 AppID 与商户号
        if (
            (appid && process.env.WECHAT_APPID && appid !== process.env.WECHAT_APPID) ||
            (mchid && process.env.WECHAT_MCHID && mchid !== process.env.WECHAT_MCHID)
        ) {
            logger.error('微信支付回调归属信息不匹配', { out_trade_no, appid, mchid })
            return res.status(400).json({ code: 'FAIL', message: '商户号或 AppID 不匹配' })
        }

        // ③ 仅当交易状态为 SUCCESS 时更新本地订单
        if (trade_state === 'SUCCESS') {
            await markOrderPaid({
                orderNo: out_trade_no,
                transactionId: transaction_id,
                paidAmountCents: Number(amount?.total)
            })
        }

        return res.status(200).json({ code: 'SUCCESS', message: '成功' })
    } catch (error) {
        logger.error('微信支付回调处理失败', { message: error.message, status: error.status })
        // 签名校验失败返回 401，其他异常返回 500 告知微信稍后重试
        const httpStatus = error.status === 401 ? 401 : 500
        return res.status(httpStatus).json({
            code: 'FAIL',
            message: error.message || '回调处理失败'
        })
    }
}

module.exports = {
    createPayment,
    paymentCallback
}
