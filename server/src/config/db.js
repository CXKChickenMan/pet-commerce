const mysql = require('mysql2/promise')
const logger = require('../utils/logger')

// 创建连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
})

// 启动时检测 MySQL 连通性（及时在日志中暴露配置或服务异常）
pool.getConnection()
  .then((conn) => {
    logger.info('MySQL 连接成功')
    conn.release()
  })
  .catch((err) => {
    logger.error('MySQL 连接失败', { message: err.message })
  })

module.exports = pool