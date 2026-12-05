const axios = require('axios')
const getImages = require('../utils/getimages')
const pool = require('../config/db')
const { success, fail, buildPagination } = require('../utils/response')
const { getOrSetCache } = require('../utils/cache')
const { wgs84ToGcj02 } = require('../utils/coordTransform')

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
  const {page,merchantName,keywords,city,sortBy,lng,lat} = req.query
  // 分页查询参数
  const currentPage = Math.max(parseInt(page) || 1, 1)
  const pageSize = 10
  const offset = (currentPage - 1) * pageSize
  const hasCoords =
    lng !== undefined &&
    lat !== undefined &&
    lng !== '' &&
    lat !== '' &&
    Number.isFinite(Number(lng)) &&
    Number.isFinite(Number(lat))
  const userLng = Number(lng)
  const userLat = Number(lat)

  // 动态构建WHERE查询条件
  const whereConditions = []
  const queryParams = []
  // 城市筛选条件（去掉末尾“市”作前缀匹配，兼容“徐州”与“徐州市”并命中索引）
  if(city && city !== '全部'){
    const normalizedCity = city.replace(/市$/, '')
    whereConditions.push('city LIKE ?')
    queryParams.push(`${normalizedCity}%`)
  }
  // 商家名字或服务词搜索条件
  if(merchantName){
    whereConditions.push('(merchant_name LIKE ? OR service LIKE ?)')
    queryParams.push(`%${merchantName}%`, `%${merchantName}%`)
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
  } else if (sortBy === 'distance' && hasCoords) {
    orderClause = 'ORDER BY (distance IS NULL) ASC, distance ASC, merchant_id ASC'
  }

  // 有用户坐标时通过 ST_Distance_Sphere 计算球面距离（单位：米）
  const selectFields = hasCoords
    ? '*, CASE WHEN lng IS NOT NULL AND lat IS NOT NULL THEN ROUND(ST_Distance_Sphere(POINT(lng, lat), POINT(?, ?))) ELSE NULL END AS distance'
    : '*'
  const selectParams = hasCoords ? [userLng, userLat] : []

  // 查询商家列表
  const [rows] = await pool.query(`SELECT ${selectFields} FROM merchants ${whereClause} ${orderClause} LIMIT ? OFFSET ?`,
    [...selectParams,...queryParams,pageSize,offset]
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

// 获取已开通服务的城市及商家数量
const getMerchantCities = async (_req, res) => {
  const [rows] = await pool.query(
    "SELECT city, COUNT(*) AS count FROM merchants WHERE city <> '' GROUP BY city ORDER BY count DESC, city ASC"
  )
  return success(res, { cities: rows }, '获取城市列表成功')
}

// 高德逆地理编码代理（将浏览器 WGS-84 坐标转为 GCJ-02 后查询并返回城市与转换后坐标）
const getRegeo = async (req, res) => {
  const amapKey = process.env.AMAP_WEB_KEY
  if (!amapKey) {
    return fail(res, 500, '未配置高德地图服务密钥')
  }

  const rawLng = Number(req.query.lng)
  const rawLat = Number(req.query.lat)
  const { lng: gcjLng, lat: gcjLat } = wgs84ToGcj02(rawLng, rawLat)

  const response = await axios.get('https://restapi.amap.com/v3/geocode/regeo', {
    params: {
      key: amapKey,
      location: `${gcjLng},${gcjLat}`
    },
    timeout: 5000
  })

  const data = response.data
  if (!data || data.status !== '1' || !data.regeocode?.addressComponent) {
    return fail(res, 502, '高德逆地理编码服务调用失败')
  }

  const { city, province } = data.regeocode.addressComponent
  const resolvedCity = Array.isArray(city)
    ? city.length > 0
      ? city[0]
      : province
    : city || province

  return success(res, { city: resolvedCity || '', lng: gcjLng, lat: gcjLat }, '逆地理编码成功')
}

// 高德地点输入提示代理（返回 GCJ-02 坐标）
const getAddressTips = async (req, res) => {
  const amapKey = process.env.AMAP_WEB_KEY
  if (!amapKey) {
    return fail(res, 500, '未配置高德地图服务密钥')
  }

  const keywords = String(req.query.keywords || '').trim()
  const city = String(req.query.city || '').trim()

  const response = await axios.get('https://restapi.amap.com/v3/assistant/inputtips', {
    params: {
      key: amapKey,
      keywords,
      city,
      datatype: 'poi'
    },
    timeout: 5000
  })

  const data = response.data
  if (!data || data.status !== '1' || !Array.isArray(data.tips)) {
    return success(res, { tips: [] }, '获取地址联想成功')
  }

  const result = []
  for (const tip of data.tips) {
    const locStr = typeof tip.location === 'string' ? tip.location : ''
    const [lngStr, latStr] = locStr.split(',')
    const lng = Number(lngStr)
    const lat = Number(latStr)
    if (!locStr || !Number.isFinite(lng) || !Number.isFinite(lat)) {
      continue
    }

    const districtText = typeof tip.district === 'string' ? tip.district : ''
    const addressText = typeof tip.address === 'string' ? tip.address : ''
    const cityMatch = districtText.match(/([^省]+市|北京市|上海市|天津市|重庆市)/)
    const parsedCity = cityMatch ? cityMatch[1] : city

    result.push({
      id: tip.id || `${tip.name}_${locStr}`,
      name: tip.name,
      district: districtText,
      address: addressText,
      city: parsedCity,
      lng,
      lat
    })
  }

  return success(res, { tips: result }, '获取地址联想成功')
}

module.exports = {
    getBannerImages,
    getPartImages,
    getMerchants,
    getMerchantCities,
    getRegeo,
    getAddressTips
}
