const path = require('path')
// 读取生产环境或者开发环境变量 需要在express
require('dotenv').config({
    path: path.join(__dirname,`../.env.${process.env.NODE_ENV || 'development'}`)
})
const cors = require('cors')
const express = require('express')
const morgan = require('morgan')
const logger = require('./utils/logger')
const homeRoute = require('./routes/home.js')
const selectRoute = require('./routes/select.js')
const authRoute = require('./routes/auth.js')
const cartRoute = require('./routes/cart.js')
const serviceRoute = require('./routes/service.js')
const addressRoute = require('./routes/address.js')
const paymentRoute = require('./routes/payment.js')
const orderRoute = require('./routes/order.js')
const notfound = require('./middleware/notfound')
const errorHandler = require('./middleware/errorHandler.js')
const { startCloseExpiredOrdersJob } = require('./jobs/closeExpiredOrders')

// 创建express实例
const app = express()

// 跨域处理中间件
app.use(cors())

// HTTP 请求日志中间件
app.use(
  morgan(':method :url :status :response-time ms', {
    stream: {
      write: (message) => logger.info(message.trim())
    }
  })
)

// 获取请求体中间件（允许上传 2MB 头像 Base64）
app.use(express.json({
    limit: '4mb',
    verify: (req,res,buf) => {
        req.rawBody = buf
    }
}))

// 静态资源托管
app.use('/images',express.static(path.join(__dirname,'../public/images')))

// 挂载路由
app.use('/home',homeRoute)
app.use('/select',selectRoute)
app.use('/auth',authRoute)
app.use('/cart',cartRoute)
app.use('/service',serviceRoute)
app.use('/address',addressRoute)
app.use('/payment',paymentRoute)
app.use('/order',orderRoute)

app.get('/', (req, res) => {
    res.send('服务运行正常')
})

// 404兜底中间件
app.use(notfound)

// 错误处理中间件
app.use(errorHandler)

app.listen(3000,()=>{
    logger.info('服务已经启动')
    startCloseExpiredOrdersJob()
})