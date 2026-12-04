// 统一成功响应
const success = (res, data = null, message = '操作成功', status = 200) => {
    return res.status(status).json({
        code: status,
        success: true,
        message,
        data
    })
}

// 统一失败响应
const fail = (res, status = 400, message = '请求失败', data = null) => {
    return res.status(status).json({
        code: status,
        success: false,
        message,
        data
    })
}

// 统一分页元信息结构
const buildPagination = (currentPage, pageSize, total) => ({
    currentPage,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize)
})

module.exports = {
    success,
    fail,
    buildPagination
}
