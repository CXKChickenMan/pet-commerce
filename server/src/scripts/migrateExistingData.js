const path = require('path')
require('dotenv').config({
    path: path.join(__dirname, `../../.env.${process.env.NODE_ENV || 'development'}`)
})

const pool = require('../config/db')
const { encryptPhoneNumber, decryptPhoneNumber, hashPhoneNumber } = require('../utils/phonenumber')

/**
 * 幂等历史数据迁移脚本：
 * 1. 将 users 表中未加密的明文手机号加密，并回填 phone_hash
 * 2. 将 cart 表中 spec_ids 为空但存在 spec 文本的记录，按 spec_value 表回填 spec_ids
 */
async function migrate() {
    try {
        // 1. 迁移 users 表
        const [users] = await pool.query('SELECT user_id, phone, phone_hash FROM users')
        let userUpdated = 0
        for (const u of users) {
            if (!u.phone) continue
            const isEncrypted = u.phone.includes(':')
            const plainPhone = isEncrypted ? decryptPhoneNumber(u.phone) : u.phone.trim()
            const encryptedPhone = isEncrypted ? u.phone : encryptPhoneNumber(plainPhone)
            const phoneHash = hashPhoneNumber(plainPhone)

            if (!isEncrypted || u.phone_hash !== phoneHash) {
                await pool.query(
                    'UPDATE users SET phone = ?, phone_hash = ? WHERE user_id = ?',
                    [encryptedPhone, phoneHash, u.user_id]
                )
                userUpdated++
            }
        }
        console.log(`[users] 迁移完成，更新 ${userUpdated} 条记录`)

        // 2. 迁移 cart 表 spec_ids
        const [carts] = await pool.query("SELECT cart_id, product_id, spec, spec_ids FROM cart WHERE spec_ids = '' AND spec IS NOT NULL AND spec != ''")
        let cartUpdated = 0
        for (const c of carts) {
            const specNames = c.spec.split(',').map((s) => s.trim()).filter(Boolean)
            if (specNames.length === 0) continue

            const [specRows] = await pool.query(
                'SELECT id, attr_id FROM spec_value WHERE product_id = ? AND value IN (?) ORDER BY attr_id ASC, id ASC',
                [c.product_id, specNames]
            )
            if (specRows.length > 0) {
                const specIdsStr = specRows.map((r) => r.id).join(',')
                await pool.query('UPDATE cart SET spec_ids = ? WHERE cart_id = ?', [specIdsStr, c.cart_id])
                cartUpdated++
            }
        }
        console.log(`[cart] 迁移完成，更新 ${cartUpdated} 条记录`)
    } finally {
        await pool.end()
    }
}

migrate().catch((err) => {
    console.error('迁移失败:', err)
    process.exit(1)
})
