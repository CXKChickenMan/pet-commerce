const pool = require('../config/db')
const { success, fail, buildPagination } = require('../utils/response')
const { getOrSetCache } = require('../utils/cache')

const CATEGORY_CACHE_TTL = 600 // 商品分类缓存 10 分钟（600 秒）

// 获取商品分类接口（接入 Redis Cache-Aside 缓存）
const getCategories = async (req, res) => {
    const categories = await getOrSetCache('cache:select:category', CATEGORY_CACHE_TTL, async () => {
        const [rows] = await pool.query('SELECT * FROM category')
        return rows
    })
    return success(res, { category: categories }, '获取商品分类成功')
}

// 根据商品分类获取商品列表接口（支持分页）
const getProducts = async (req,res) => {
    const category_id = Number(req.query.category_id)
    const page = Number(req.query.page) || 1
    const pageSize = Number(req.query.pageSize) || 10
    const offset = (page - 1) * pageSize

    const [[{ total }]] = await pool.query(
        'SELECT COUNT(*) AS total FROM products WHERE category_id = ?',
        [category_id]
    )
    const [rows] = await pool.query(
        'SELECT * FROM products WHERE category_id = ? ORDER BY id ASC LIMIT ? OFFSET ?',
        [category_id, pageSize, offset]
    )

    return success(
        res,
        {
            products: rows,
            pagination: buildPagination(page, pageSize, total)
        },
        '获取商品列表成功'
    )
}


// 获取商品详情图接口
const getDetail = async (req, res) => {
    const { product_id } = req.query
    if (!product_id) {
        return fail(res, 400, '缺少 product_id 参数')
    }

    let [detail] = await pool.query(
        'SELECT * FROM products_images WHERE product_id = ?',
        [product_id]
    )

    // 兜底：如果该商品还没录详情图，默认返回 1 号商品的详情图
    if (detail.length === 0) {
        ;[detail] = await pool.query(
            'SELECT * FROM products_images WHERE product_id = 1'
        )
    }

    return success(res, detail, '获取商品详情图成功')
}


module.exports = {
    getCategories,
    getProducts,
    getDetail
}