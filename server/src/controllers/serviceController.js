const pool = require('../config/db')
const { success, fail } = require('../utils/response')

// 根据商家id获取商家服务列表接口
const getMerchantServices = async (req, res) => {
    const { merchant_id } = req.query
    if (!merchant_id) {
        return fail(res, 400, '缺少 merchant_id 参数')
    }

    const [rows] = await pool.query(
        'SELECT * FROM merchant_service WHERE merchant_id = ?',
        [merchant_id]
    )

    return success(res, rows, '获取商家服务列表成功')
}

module.exports = {
    getMerchantServices
}
