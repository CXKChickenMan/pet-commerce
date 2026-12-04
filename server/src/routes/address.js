const express = require('express')
const { authenticateToken } = require('../middleware/authenticateToken')
const validate = require('../middleware/validate')
const {
    addAddressSchema,
    updateAddressSchema,
    deleteAddressSchema
} = require('../validators/addressValidator')
const {
    getAddressList,
    addAddress,
    updateAddress,
    deleteAddress
} = require('../controllers/addressController')

// 创建路由实例
const router = express.Router()

// 地址管理接口全部需要登录鉴权
router.use(authenticateToken)

// 获取收货地址列表
router.get('/', getAddressList)

// 新增收货地址
router.post('/', validate(addAddressSchema), addAddress)

// 修改收货地址
router.put('/:id', validate(updateAddressSchema), updateAddress)

// 删除收货地址
router.delete('/:id', validate(deleteAddressSchema), deleteAddress)

module.exports = router
