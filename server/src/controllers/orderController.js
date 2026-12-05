const crypto = require('crypto')
const pool = require('../config/db')
const { success, fail, buildPagination } = require('../utils/response')
const BizError = require('../utils/BizError')
const { calculateItemPrice } = require('../services/pricingService')

// 生成唯一订单号：ORD + YYYYMMDDHHmmss + 6位随机数
const generateOrderNo = () => {
    const now = new Date()
    const pad = (n) => String(n).padStart(2, '0')
    const ts = [
        now.getFullYear(),
        pad(now.getMonth() + 1),
        pad(now.getDate()),
        pad(now.getHours()),
        pad(now.getMinutes()),
        pad(now.getSeconds())
    ].join('')
    return `ORD${ts}${crypto.randomInt(100000, 1000000)}`
}

// 1. 创建订单（支持购物车 cart_ids 下单 & 直接购买 item，事务扣库存防超卖）
const createOrder = async (req, res) => {
    const userId = req.user.user_id
    const { address_id, cart_ids, item } = req.body

    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()

        // ① 校验收货地址归属并拍快照
        const [addrRows] = await conn.query(
            'SELECT * FROM address WHERE id = ? AND user_id = ?',
            [address_id, userId]
        )
        const address = addrRows[0]
        if (!address) {
            throw new BizError(404, '收货地址不存在')
        }
        const receiverAddress = `${address.province}${address.city}${address.district}${address.detail}`

        // ② 整理待下单商品列表：把“购物车结算”和“立即购买”统一成同一格式 [{ product_id, spec_ids, quantity }]
        let purchaseList = []
        let uniqueCartIds = [] // 记录去重后的购物车 ID，最后结算成功时用来删掉对应购物车项
        if (cart_ids) {
            uniqueCartIds = Array.from(new Set(cart_ids.map(Number)))
            const [cartRows] = await conn.query(
                'SELECT * FROM cart WHERE user_id = ? AND cart_id IN (?)',
                [userId, uniqueCartIds]
            )
            // 查出的条数必须和去重后的 ID 数一致，防止有人传不存在或别人的 cart_id
            if (cartRows.length !== uniqueCartIds.length) {
                throw new BizError(400, '部分购物车商品不存在或已失效')
            }
            purchaseList = cartRows.map((row) => ({
                product_id: row.product_id,
                spec_ids: row.spec_ids || '',
                quantity: Number(row.count)
            }))
        } else {
            purchaseList = [
                {
                    product_id: item.product_id,
                    spec_ids: item.spec_ids || [],
                    quantity: Number(item.quantity)
                }
            ]
        }

        // ③ 服务端统一算价 + 按 product_id 合并待扣库存数量
        const orderItemsData = []      // 存放即将写入 order_items 表的明细快照数组
        const stockNeededMap = new Map() // key: product_id, value: 本单该商品总共要扣的件数（同商品不同规格合并扣）
        let totalAmountCents = 0       // 整笔订单总金额（单位：分，用整数防浮点误差）

        for (const entry of purchaseList) {
            // 查库校验规格并算出真实单价（分/元）及规范化的规格文本、规格 ID
            const { product, unitPriceCents, unitPrice, specText, specIdsStr } = await calculateItemPrice(
                conn,
                entry.product_id,
                entry.spec_ids
            )
            // 该行商品小计（分）= 单价（分）* 购买数量
            const subtotalCents = unitPriceCents * entry.quantity
            totalAmountCents += subtotalCents

            // 累加同一个 product_id 需要扣减的总件数
            stockNeededMap.set(
                product.id,
                (stockNeededMap.get(product.id) || 0) + entry.quantity
            )

            // 组装订单明细快照（下单后即使商品改价/改名，历史订单不受影响）
            orderItemsData.push({
                product_id: product.id,
                product_name: product.name,
                product_image: product.main_pic || '',
                spec: specText,
                spec_ids: specIdsStr,
                unit_price: unitPrice,
                quantity: entry.quantity,
                subtotal: Number((subtotalCents / 100).toFixed(2))
            })
        }

        // ④ 按 product_id 从小到大原子扣减库存（固定顺序防并发死锁，WHERE stock >= ? 防超卖）
        const sortedProductIds = Array.from(stockNeededMap.keys()).sort((a, b) => a - b)
        for (const productId of sortedProductIds) {
            const qty = stockNeededMap.get(productId)
            const [stockRes] = await conn.query(
                'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?',
                [qty, productId, qty]
            )
            // 受影响行数为 0 说明库存不足，抛错触发 catch 中的 rollback 回滚整笔事务
            if (stockRes.affectedRows === 0) {
                throw new BizError(409, '部分商品库存不足，请刷新后重试')
            }
        }

        // ⑤ 写入订单主表（15 分钟后过期）与明细表
        const orderNo = generateOrderNo()
        const totalAmount = Number((totalAmountCents / 100).toFixed(2)) // 分转元（保留两位小数）

        const [orderRes] = await conn.query(
            `INSERT INTO orders
                (order_no, user_id, total_amount, status, receiver_name, receiver_phone, receiver_address, expires_at)
             VALUES (?, ?, ?, 'PENDING', ?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
            [orderNo, userId, totalAmount, address.name, address.phone, receiverAddress]
        )
        const orderId = orderRes.insertId

        for (const oi of orderItemsData) {
            await conn.query(
                `INSERT INTO order_items
                    (order_id, product_id, product_name, product_image, spec, spec_ids, unit_price, quantity, subtotal)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    orderId,
                    oi.product_id,
                    oi.product_name,
                    oi.product_image,
                    oi.spec,
                    oi.spec_ids,
                    oi.unit_price,
                    oi.quantity,
                    oi.subtotal
                ]
            )
        }

        // ⑥ 若为购物车下单，原子删除已结算的购物车记录并校验删行数量，防止并发重复建单
        if (uniqueCartIds.length > 0) {
            const [deleteRes] = await conn.query(
                'DELETE FROM cart WHERE user_id = ? AND cart_id IN (?)',
                [userId, uniqueCartIds]
            )
            if (deleteRes.affectedRows !== uniqueCartIds.length) {
                throw new BizError(409, '部分购物车商品已结算或被修改，请刷新后重试')
            }
        }

        await conn.commit()

        return success(
            res,
            {
                order_id: orderId,
                order_no: orderNo,
                total_amount: totalAmount,
                status: 'PENDING',
                items: orderItemsData
            },
            '下单成功',
            201
        )
    } catch (error) {
        await conn.rollback()
        throw error
    } finally {
        conn.release()
    }
}

// 2. 获取当前用户的订单列表（支持按 status 筛选 + 统一分页 + 批量附带商品明细）
const getOrderList = async (req, res) => {
    const userId = req.user.user_id
    const { status } = req.query
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 10
    const offset = (page - 1) * pageSize // SQL 跳过的条数

    // 动态拼接 WHERE 条件：默认只查当前用户，传了 status 再追加状态筛选
    const whereConditions = ['user_id = ?']
    const queryParams = [userId]

    if (status) {
        whereConditions.push('status = ?')
        queryParams.push(status)
    }

    const whereClause = 'WHERE ' + whereConditions.join(' AND ')

    // ① 查总条数（用于计算总页数）+ 查当前页的订单主表列表
    const [[{ total }]] = await pool.query(
        `SELECT COUNT(*) AS total FROM orders ${whereClause}`,
        queryParams
    )
    const [orders] = await pool.query(
        `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        [...queryParams, pageSize, offset]
    )

    // ② 一次性批量查出当前页所有订单的明细，避免循环查库（N+1 问题）
    if (orders.length > 0) {
        const orderIds = orders.map((o) => o.id) // 提取当前页所有订单的主键 ID 数组
        const [items] = await pool.query(
            'SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id ASC',
            [orderIds]
        )
        // 用 Map 按 order_id 把明细分组：key = order_id, value = 该订单的商品明细数组
        const itemsMap = new Map()
        for (const item of items) {
            if (!itemsMap.has(item.order_id)) {
                itemsMap.set(item.order_id, [])
            }
            itemsMap.get(item.order_id).push(item)
        }
        // 把对应的明细数组挂到每笔订单的 items 字段上
        for (const order of orders) {
            order.items = itemsMap.get(order.id) || []
        }
    }

    return success(
        res,
        {
            list: orders,
            pagination: buildPagination(page, pageSize, total)
        },
        '获取订单列表成功'
    )
}

// 3. 获取单笔订单详情（含商品明细）
const getOrderDetail = async (req, res) => {
    const userId = req.user.user_id
    const { order_no } = req.params

    // 按 order_no + user_id 查询，确保用户只能看自己的订单
    const [orders] = await pool.query(
        'SELECT * FROM orders WHERE order_no = ? AND user_id = ?',
        [order_no, userId]
    )
    const order = orders[0]
    if (!order) {
        return fail(res, 404, '订单不存在')
    }

    // 查出该笔订单的所有商品明细
    const [items] = await pool.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
        [order.id]
    )

    return success(res, { ...order, items }, '获取订单详情成功')
}

// 4. 取消待支付订单（条件更新防重复退库存 + 事务恢复库存）
const cancelOrder = async (req, res) => {
    const userId = req.user.user_id
    const { order_no } = req.params

    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()

        // ① 校验订单归属
        const [orders] = await conn.query(
            'SELECT id, status FROM orders WHERE order_no = ? AND user_id = ?',
            [order_no, userId]
        )
        const order = orders[0]
        if (!order) {
            await conn.rollback()
            return fail(res, 404, '订单不存在')
        }

        // ② 条件更新：只有 PENDING 状态才能改为 CANCELLED，防止并发重复退库存
        const [updateRes] = await conn.query(
            "UPDATE orders SET status = 'CANCELLED', closed_at = NOW() WHERE id = ? AND user_id = ? AND status = 'PENDING'",
            [order.id, userId]
        )
        if (updateRes.affectedRows === 0) {
            await conn.rollback()
            return fail(res, 409, '仅待支付订单可取消')
        }

        // ③ 查明细并按 product_id 合并恢复库存
        const [items] = await conn.query(
            'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
            [order.id]
        )
        // key: product_id, value: 需要加回商品表的总件数
        const restoreMap = new Map()
        for (const item of items) {
            restoreMap.set(item.product_id, (restoreMap.get(item.product_id) || 0) + Number(item.quantity))
        }
        // 按 product_id 从小到大排序加回库存，与下单扣库存顺序一致，防死锁
        const sortedProductIds = Array.from(restoreMap.keys()).sort((a, b) => a - b)
        for (const productId of sortedProductIds) {
            await conn.query(
                'UPDATE products SET stock = stock + ? WHERE id = ?',
                [restoreMap.get(productId), productId]
            )
        }

        await conn.commit()
        return success(res, { order_no, status: 'CANCELLED' }, '订单已取消')
    } catch (error) {
        await conn.rollback()
        throw error
    } finally {
        conn.release()
    }
}

module.exports = {
    createOrder,
    getOrderList,
    getOrderDetail,
    cancelOrder
}
