const BizError = require('../utils/BizError')

/**
 * 规范化规格 ID 输入：支持数组 [4, 2] 或逗号字符串 '4,2'，去重并转为正整数数组
 */
const normalizeSpecIds = (rawSpecIds) => {
    if (!rawSpecIds) return []
    const list = Array.isArray(rawSpecIds)
        ? rawSpecIds
        : String(rawSpecIds).split(',').filter(Boolean)

    const unique = new Set()
    for (const item of list) {
        const id = Number(item)
        if (!Number.isInteger(id) || id <= 0) {
            throw new BizError(400, '规格参数格式无效')
        }
        unique.add(id)
    }
    return Array.from(unique)
}

/**
 * 服务端统一算价函数（购物车与下单共用）
 * @param {object} conn - MySQL 连接或连接池（pool / connection）
 * @param {number} productId - 商品 ID
 * @param {number[]|string} rawSpecIds - 选中的 spec_value.id 列表（无规格商品可传 [] 或 ''）
 * @returns {Promise<{ product, unitPriceCents, unitPrice, specText, specIdsStr }>}
 */
const calculateItemPrice = async (conn, productId, rawSpecIds = []) => {
    // 1. 查询商品基础信息
    const [productRows] = await conn.query(
        'SELECT id, name, price, stock, main_pic FROM products WHERE id = ?',
        [productId]
    )
    const product = productRows[0]
    if (!product) {
        throw new BizError(404, '商品不存在')
    }

    // 2. 查询该商品在数据库中的所有规格值
    const [allSpecRows] = await conn.query(
        'SELECT id, attr_id, value, multiple FROM spec_value WHERE product_id = ? ORDER BY attr_id ASC, id ASC',
        [productId]
    )

    const specIds = normalizeSpecIds(rawSpecIds)

    // 3. 无规格商品（如 3~29 号商品）：直接用基础价
    if (allSpecRows.length === 0) {
        if (specIds.length > 0) {
            throw new BizError(400, '该商品无可选规格')
        }
        const unitPriceCents = Math.round(Number(product.price) * 100)
        return {
            product,
            unitPriceCents,
            unitPrice: Number((unitPriceCents / 100).toFixed(2)),
            specText: '',
            specIdsStr: ''
        }
    }

    // 4. 有规格商品（如 1、2 号商品）：校验每个规格属性都必须且只能选一个值
    const requiredAttrIds = new Set(allSpecRows.map((row) => row.attr_id))
    const specMap = new Map(allSpecRows.map((row) => [row.id, row]))

    const selectedRows = []
    const selectedAttrIds = new Set()

    for (const id of specIds) {
        const specRow = specMap.get(id)
        if (!specRow) {
            throw new BizError(400, '所选商品规格无效')
        }
        if (selectedAttrIds.has(specRow.attr_id)) {
            throw new BizError(400, '同一规格属性不能重复选择')
        }
        selectedAttrIds.add(specRow.attr_id)
        selectedRows.push(specRow)
    }

    if (selectedAttrIds.size !== requiredAttrIds.size) {
        throw new BizError(400, '请选择完整的商品规格')
    }

    // 按 attr_id ASC, id ASC 固定排序，保证 spec_ids 和 spec 文本唯一一致
    selectedRows.sort((a, b) => (a.attr_id - b.attr_id) || (a.id - b.id))

    // 5. 先合并所有规格倍率，最后统一四舍五入为整数“分”，避免多次中间舍入误差
    let totalMultiple = 1
    for (const row of selectedRows) {
        totalMultiple *= Number(row.multiple || 1)
    }
    const unitPriceCents = Math.round(Number(product.price) * 100 * totalMultiple)

    return {
        product,
        unitPriceCents,
        unitPrice: Number((unitPriceCents / 100).toFixed(2)),
        specText: selectedRows.map((row) => row.value).join(','),
        specIdsStr: selectedRows.map((row) => row.id).join(',')
    }
}

module.exports = {
    calculateItemPrice,
    normalizeSpecIds
}
