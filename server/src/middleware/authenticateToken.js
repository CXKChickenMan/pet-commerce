const jwt = require('jsonwebtoken')
const { fail } = require('../utils/response')

const authenticateToken = (req,res,next) => {
    const authHeader = req.headers['authorization']
    const token = authHeader && authHeader.split(' ')[1]
    if(!token){
        return fail(res, 401, '未提供有效令牌')
    }
    try{
        const user = jwt.verify(token,process.env.JWT_SECRET)
        // 只允许 accessToken 访问业务接口
        if (user.type !== 'access') {
            return fail(res, 401, '无效令牌类型')
        }
        req.user = user
        next()
    }catch(error){
        if(error.name === 'TokenExpiredError'){
            return fail(res, 401, '令牌已过期')
        }
        return fail(res, 401, '无效令牌')
    }
}

module.exports = {
    authenticateToken
}