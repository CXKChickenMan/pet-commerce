const pool = require('../config/db')
const { success, fail } = require('../utils/response')
const BizError = require('../utils/BizError')

// 公共方法：校验收货地址必填字段
const validateAddress = ({ name, phone, province, city, district, detail }) => {
    if (!name || !phone || !province || !city || !district || !detail) {
        throw new BizError(400, '请填写完整的收货地址信息')
    }
}

// 公共方法：如果设为默认地址，先把该用户原有的默认地址全部取消（在事务连接 conn 中执行）
const resetDefaultIfNeeded = async (conn, userId, is_default) => {
    if (Number(is_default) === 1) {
        await conn.query('UPDATE address SET is_default = 0 WHERE user_id = ?', [userId])
    }
}

// 1. 获取当前用户的收货地址列表（默认地址排最前）
const getAddressList = async (req, res) => {
    const userId = req.user.user_id
    const [rows] = await pool.query(
        'SELECT * FROM address WHERE user_id = ? ORDER BY is_default DESC, id DESC',
        [userId]
    )
    return success(res, rows, '获取地址列表成功')
}

// 2. 新增收货地址（使用事务保证“取消旧默认 + 新增默认”原子性）
const addAddress = async (req, res) => {
    const userId = req.user.user_id
    const { name, phone, province, city, district, detail, is_default = 0 } = req.body || {}

    validateAddress({ name, phone, province, city, district, detail })

    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()
        await resetDefaultIfNeeded(conn, userId, is_default)

        const [result] = await conn.query(
            'INSERT INTO address (name, phone, province, city, district, detail, is_default, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, phone, province, city, district, detail, Number(is_default) === 1 ? 1 : 0, userId]
        )

        await conn.commit()
        return success(res, { id: result.insertId }, '新增地址成功')
    } catch (error) {
        await conn.rollback()
        throw error
    } finally {
        conn.release()
    }
}

// 3. 修改收货地址（使用事务保证“取消旧默认 + 更新目标地址”原子性）
const updateAddress = async (req, res) => {
    const userId = req.user.user_id
    const addressId = req.params.id
    const { name, phone, province, city, district, detail, is_default = 0 } = req.body || {}

    validateAddress({ name, phone, province, city, district, detail })

    const conn = await pool.getConnection()
    try {
        await conn.beginTransaction()
        await resetDefaultIfNeeded(conn, userId, is_default)

        const [result] = await conn.query(
            'UPDATE address SET name = ?, phone = ?, province = ?, city = ?, district = ?, detail = ?, is_default = ? WHERE id = ? AND user_id = ?',
            [name, phone, province, city, district, detail, Number(is_default) === 1 ? 1 : 0, addressId, userId]
        )

        if (result.affectedRows === 0) {
            await conn.rollback()
            return fail(res, 404, '收货地址不存在')
        }

        await conn.commit()
        return success(res, null, '修改地址成功')
    } catch (error) {
        await conn.rollback()
        throw error
    } finally {
        conn.release()
    }
}

// 4. 删除收货地址
const deleteAddress = async (req, res) => {
    const userId = req.user.user_id
    const addressId = req.params.id

    const [result] = await pool.query(
        'DELETE FROM address WHERE id = ? AND user_id = ?',
        [addressId, userId]
    )

    if (result.affectedRows === 0) {
        return fail(res, 404, '收货地址不存在')
    }

    return success(res, null, '删除地址成功')
}

module.exports = {
    getAddressList,
    addAddress,
    updateAddress,
    deleteAddress
}
