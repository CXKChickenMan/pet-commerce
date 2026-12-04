const { rateLimit } = require('express-rate-limit')
const { RedisStore } = require('rate-limit-redis')
const redis = require('../config/redis')
const { fail } = require('../utils/response')

// 创建基于 Redis 的 IP 限流中间件
const createLimiter = ({ windowMs, max, prefix }) =>
    rateLimit({
        windowMs,                       // 时间窗口（毫秒）
        limit: max,                     // 窗口内同一 IP 最大请求次数
        standardHeaders: 'draft-8',     // 返回标准限流响应头
        legacyHeaders: false,
        store: new RedisStore({
            prefix,
            // 把 RedisStore 的命令转交给项目里的 ioredis 实例执行
            sendCommand: (...args) => redis.call(...args)
        }),
        handler: (req, res) => fail(res, 429, '请求过于频繁，请稍后再试')
    })

// 发短信接口：同一 IP 每分钟最多 5 次
const smsRateLimiter = createLimiter({
    windowMs: 60 * 1000,
    max: 5,
    prefix: 'rl:sms:'
})

// 登录与短信校验接口：同一 IP 每分钟最多 10 次
const authRateLimiter = createLimiter({
    windowMs: 60 * 1000,
    max: 10,
    prefix: 'rl:auth:'
})

module.exports = {
    smsRateLimiter,
    authRateLimiter
}
