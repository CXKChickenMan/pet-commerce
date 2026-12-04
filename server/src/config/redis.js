const Redis = require('ioredis')
const logger = require('../utils/logger')

const redis = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined
})

redis.on('connect', () => {
  logger.info('Redis 连接成功')
})

redis.on('error', (err) => {
  logger.error('Redis 连接异常', { message: err.message })
})

module.exports = redis