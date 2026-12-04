const BizError = require('../utils/BizError')

/**
 * 通用 Joi 参数校验中间件
 * @param {Object} schemas 支持 { body, query, params } 三个维度的 Joi 校验规则
 */
const validate = (schemas) => {
    return (req, res, next) => {
        for (const key of ['body', 'query', 'params']) {
            if (!schemas[key]) continue

            const { error, value } = schemas[key].validate(req[key] || {}, {
                stripUnknown: true // 自动剔除未在规则中声明的多余字段
            })

            if (error) {
                throw new BizError(400, error.details[0].message)
            }

            // Express 5 中 req.query 为只读 getter，使用 defineProperty 兼容覆写
            if (key === 'query') {
                Object.defineProperty(req, 'query', {
                    value,
                    writable: true,
                    enumerable: true,
                    configurable: true
                })
            } else {
                req[key] = value
            }
        }
        next()
    }
}

module.exports = validate
