const { fail } = require('../utils/response')

const notfound = (req,res) => { 
    return fail(res, 404, `请求资源不存在:${req.originalUrl}`)
}

module.exports = notfound