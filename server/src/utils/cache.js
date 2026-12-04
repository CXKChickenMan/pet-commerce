const redis = require('../config/redis')
const logger = require('./logger')

/**
 * Cache-Aside（旁路缓存）公共封装：先查 Redis，未命中再查源数据并回写 Redis
 * 自带降级兜底：若 Redis 异常，记录告警后自动回退直接查源数据，不影响接口可用性
 *
 * @param {string} key - Redis 键名（如 'cache:select:category'）
 * @param {number} ttlSeconds - 缓存过期时间（秒），如 600（10 分钟）
 * @param {Function} fetcher - 未命中时获取源数据的异步函数
 */
const getOrSetCache = async (key, ttlSeconds, fetcher) => {
    // 1. 先尝试从 Redis 读取缓存
    try {
        const cached = await redis.get(key)
        if (cached !== null) {
            return JSON.parse(cached)
        }
    } catch (error) {
        logger.warn('Redis 读缓存失败，降级直查源数据', { key, message: error.message })
    }

    // 2. 缓存未命中：调用 fetcher 从 MySQL / 磁盘读取真实数据
    const freshData = await fetcher()

    // 3. 将最新数据序列化后回写 Redis 并设置过期时间
    try {
        await redis.set(key, JSON.stringify(freshData), 'EX', ttlSeconds)
    } catch (error) {
        logger.warn('Redis 写缓存失败（不影响本次响应）', { key, message: error.message })
    }

    return freshData
}

module.exports = {
    getOrSetCache
}
