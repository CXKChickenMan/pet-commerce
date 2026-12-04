const cron = require('node-cron')
const pool = require('../config/db')
const logger = require('../utils/logger')

// 防重叠执行开关：若上一轮定时任务还没扫完，本轮直接跳过
let isRunning = false

/**
 * 关闭单笔超时订单并恢复商品库存（独立 MySQL 事务）
 */
const closeSingleExpiredOrder = async (orderId, orderNo) => {
    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()

        // ① 条件更新：只有仍为 PENDING 且已过期的订单才能改为 CLOSED（防止与支付回调冲突）
        const [updateRes] = await conn.query(
            `UPDATE orders
             SET status = 'CLOSED', closed_at = NOW()
             WHERE id = ? AND status = 'PENDING' AND expires_at <= NOW()`,
            [orderId]
        )

        // 若受影响行数为 0（比如刚刚被用户支付或取消），直接回滚跳过
        if (updateRes.affectedRows === 0) {
            await conn.rollback()
            return false
        }

        // ② 查询该订单的所有商品明细，按 product_id 合并待恢复库存件数
        const [items] = await conn.query(
            'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
            [orderId]
        )
        const restoreMap = new Map() // key: product_id, value: 需退回商品表的库存件数
        for (const item of items) {
            restoreMap.set(item.product_id, (restoreMap.get(item.product_id) || 0) + Number(item.quantity))
        }

        // ③ 按 product_id 从小到大排序加回库存，防并发死锁
        const sortedProductIds = Array.from(restoreMap.keys()).sort((a, b) => a - b)
        for (const productId of sortedProductIds) {
            await conn.query(
                'UPDATE products SET stock = stock + ? WHERE id = ?',
                [restoreMap.get(productId), productId]
            )
        }

        await conn.commit()
        logger.info('超时订单已自动关闭并恢复库存', { orderId, orderNo })
        return true
    } catch (error) {
        await conn.rollback()
        logger.error('关闭超时订单失败', { orderId, orderNo, message: error.message })
        return false
    } finally {
        conn.release()
    }
}

/**
 * 扫描并关闭一批超时未支付订单（每次最多处理 50 笔，避免单次锁表时间过长）
 */
const runCloseExpiredOrders = async () => {
    if (isRunning) return
    isRunning = true

    try {
        // 利用 (status, expires_at) 联合索引快速查出已过期的待支付订单
        const [expiredOrders] = await pool.query(
            `SELECT id, order_no
             FROM orders
             WHERE status = 'PENDING' AND expires_at <= NOW()
             LIMIT 50`
        )

        for (const order of expiredOrders) {
            await closeSingleExpiredOrder(order.id, order.order_no)
        }
    } catch (error) {
        logger.error('扫描超时订单任务执行异常', { message: error.message })
    } finally {
        isRunning = false
    }
}

/**
 * 启动定时任务：每分钟执行一次（cron 表达式 '* * * * *'）
 */
const startCloseExpiredOrdersJob = () => {
    const task = cron.schedule('* * * * *', () => {
        runCloseExpiredOrders()
    })
    logger.info('超时自动关单定时任务已启动（每分钟扫描一次）')
    return task
}

module.exports = {
    startCloseExpiredOrdersJob,
    runCloseExpiredOrders
}
