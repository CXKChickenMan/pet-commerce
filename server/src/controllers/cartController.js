const pool = require('../config/db')
const { success, fail } = require('../utils/response')
const { calculateItemPrice } = require('../services/pricingService')

// 获取用户购物车商品列表
const getCartProducts = async (req,res)=>{
    // 通过用户id查询用户购物车列表
    const userid = req.user.user_id
    if(!userid){
        return fail(res, 400, '未传入用户id')
    }
    // 查询数据库
    const [rows] = await pool.query('SELECT * FROM cart WHERE user_id = ?',[userid])
    return success(res, rows, '获取用户购物车成功')
}

// 根据商品id获取商品规格
const getSpec = async (req,res) => {
    const productId = req.query.product_id
    const [rows] = await pool.query(`
        SELECT sa.id AS attr_id,
        sa.attr_name,
        sv.id AS value_id,
        sv.value,
        sv.multiple
        FROM spec_attribute sa
        JOIN spec_value sv
        ON sa.id = sv.attr_id
        WHERE sv.product_id = ?
        ORDER BY sa.id,sv.id;
        `,[productId])
    // 对数据进行二次处理返回给前端
    const group = {}
    rows.forEach(row => {
        if(!group[row.attr_id]){
            group[row.attr_id] = {
                'attr_id': row.attr_id,
                'attr_name': row.attr_name,
                'values':[]
            }
        }
        group[row.attr_id].values.push({
            'value_id': row.value_id,
            'value': row.value,
            'multiple': row.multiple
        })
    })
    return success(res, Object.values(group), '获取商品规格成功')
}

// 根据用户id以及所选商品加入购物车（服务端查库算价 + 按 spec_ids 合并同款）
const addToCart = async (req,res) => {
    const userId = req.user.user_id
    const { product_id, spec_ids = [], count } = req.body || {}

    // 1. 服务端查库校验商品与规格，并计算真实单价
    const { product, unitPrice, specText, specIdsStr } = await calculateItemPrice(pool, product_id, spec_ids)

    // 2. 按 user_id + product_id + spec_ids 判断是否已有同款商品
    const [rows] = await pool.query(
        'SELECT cart_id FROM cart WHERE user_id = ? AND product_id = ? AND spec_ids = ?',
        [userId, product.id, specIdsStr]
    )

    if (rows.length > 0) {
        await pool.query(
            'UPDATE cart SET count = count + ?, price = ?, spec = ? WHERE cart_id = ? AND user_id = ?',
            [count, unitPrice, specText, rows[0].cart_id, userId]
        )
    } else {
        await pool.query(
            'INSERT INTO cart (product_id, user_id, name, price, count, main_pic, spec, spec_ids) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [product.id, userId, product.name, unitPrice, count, product.main_pic || '', specText, specIdsStr]
        )
    }

    return success(res, { price: unitPrice, spec: specText, spec_ids: specIdsStr }, '加入购物车成功')
}

// 从购物车中删除商品
const deleteProducts = async (req,res) => {
    const userId = req.user.user_id
    const cartId = req.params.cart_id
    const [result] = await pool.query('DELETE FROM cart WHERE user_id = ? AND cart_id = ?',[userId,cartId])
    if (result.affectedRows === 0) {
        return fail(res, 404, '购物车商品不存在')
    }
    return success(res, null, '删除商品成功')
}

// 修改购物车商品数量（+ / -）
const updateCartCount = async (req, res) => {
    const userId = req.user.user_id
    const cartId = req.params.cart_id
    const { count } = req.body || {}

    if (count === undefined || Number.isNaN(Number(count))) {
        return fail(res, 400, '请传入有效的商品数量')
    }

    const newCount = Number(count)
    if (newCount <= 0) {
        // 数量减到 0 及以下时，直接从购物车删除该商品
        const [result] = await pool.query('DELETE FROM cart WHERE cart_id = ? AND user_id = ?', [cartId, userId])
        if (result.affectedRows === 0) {
            return fail(res, 404, '购物车商品不存在')
        }
        return success(res, null, '商品已从购物车移除')
    }

    const [result] = await pool.query(
        'UPDATE cart SET count = ? WHERE cart_id = ? AND user_id = ?',
        [newCount, cartId, userId]
    )

    if (result.affectedRows === 0) {
        return fail(res, 404, '购物车商品不存在')
    }

    return success(res, null, '修改商品数量成功')
}

module.exports = {
    getCartProducts,
    getSpec,
    addToCart,
    deleteProducts,
    updateCartCount
}