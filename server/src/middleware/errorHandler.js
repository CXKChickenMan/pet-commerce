const logger = require('../utils/logger')
const { fail } = require('../utils/response')

const errorHandler = (err, req, res, next) => {
  logger.error('请求异常', {
    method: req.method,
    url: req.originalUrl,
    userId: req.user?.user_id || null,
    message: err.message,
    stack: err.stack
  })

  const status = err.status || 500
  const isProdServerErr = status >= 500 && process.env.NODE_ENV === 'production'
  const message = isProdServerErr ? '服务器内部错误，请稍后再试' : (err.message || '服务器内部错误')

  return fail(res, status, message)
}

module.exports = errorHandler