const getImages = require('../utils/getimages')
const pool = require('../config/db')
const { success, buildPagination } = require('../utils/response')
const { getOrSetCache } = require('../utils/cache')

const HOME_IMAGE_CACHE_TTL = 600 // 首页静态图片列表缓存 10 分钟（600 秒）

// banner接口请求处理（接入 Redis Cache-Aside 缓存）
const getBannerImages = async (req, res) => {
  const folderName = req.path.slice(1)
  const images = await getOrSetCache('cache:home:banner', HOME_IMAGE_CACHE_TTL, () => getImages(folderName))
  return success(res, { banner: images }, '获取图片成功')
}

// part接口请求处理（接入 Redis Cache-Aside 缓存）
const getPartImages = async (req, res) => {
  const folderName = req.path.slice(1)
  const images = await getOrSetCache('cache:home:part', HOME_IMAGE_CACHE_TTL, () => getImages(folderName))
  return success(res, { part: images }, '获取图片成功')
}

// merchants商家列表请求处理
const getMerchants = async (req,res) => {
  // 解构查询参数
  const {page,merchantName,keywords,sortBy} = req.query
  // 分页查询参数
  const currentPage = Math.max(parseInt(page) || 1, 1)
  const pageSize = 10
  const offset = (currentPage - 1) * pageSize
  // 动态构建WHERE查询条件
  const whereConditions = []
  const queryParams = []
  // 商家名字查询条件
  if(merchantName){
    whereConditions.push('merchant_name LIKE ?')
    queryParams.push(`%${merchantName}%`)
  }
  // 服务查询条件
  if(keywords){
    whereConditions.push('service LIKE ?')
    queryParams.push(`%${keywords}%`)
  }
  // WHERE查询语句
  let whereClause = ''
  if(whereConditions.length > 0){
    whereClause = 'WHERE ' + whereConditions.join(' AND ')
  } 
  // ORDER排序语句（保证默认及同分时按主键 merchant_id 稳定排序，避免跨页重复/漏项）
  let orderClause = 'ORDER BY merchant_id ASC'
  if (sortBy === 'rating') {
    orderClause = 'ORDER BY rating DESC, merchant_id ASC'
  } else if (sortBy === 'rating_asc') {
    orderClause = 'ORDER BY rating ASC, merchant_id ASC'
  }
  // 查询商家列表
  const [rows] = await pool.query(`SELECT * FROM merchants ${whereClause} ${orderClause} LIMIT ? OFFSET ?`,
    [...queryParams,pageSize,offset]
  )
  // 获取分页总数
  const [totalRes] = await pool.query(`SELECT COUNT(*) AS total FROM merchants ${whereClause}`,queryParams)
  const total = totalRes[0].total
  // 返回结果
  return success(
    res,
    {
      list: rows,
      pagination: buildPagination(currentPage, pageSize, total)
    },
    '查询商家列表成功'
  )


}

module.exports = {
    getBannerImages,
    getPartImages,
    getMerchants
}
