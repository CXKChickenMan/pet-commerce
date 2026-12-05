const path = require('path')
const mysql = require('mysql2/promise')
require('dotenv').config({
  path: path.resolve(__dirname, '../../.env.development')
})

/**
 * 确定性伪随机数生成器（Mulberry32），保证每次运行生成一致的数据集
 */
function createRng(seed) {
  let a = seed >>> 0
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rng = createRng(20261205)

function randInt(min, max) {
  return Math.floor(rng() * (max - min + 1)) + min
}

function pickOne(arr) {
  return arr[Math.floor(rng() * arr.length)]
}

function pickMany(arr, minCount, maxCount) {
  const count = randInt(minCount, Math.min(maxCount, arr.length))
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}

const SERVICE_CATALOG = {
  洗澡: { name: '宠物洗澡', min: 45, max: 78, unit: '次' },
  美容: { name: '宠物美容', min: 78, max: 148, unit: '次' },
  寄养: { name: '宠物寄养', min: 45, max: 88, unit: '天' },
  摄影: { name: '宠物摄影', min: 118, max: 198, unit: '次' },
  接送: { name: '宠物接送', min: 22, max: 45, unit: '次' },
  疫苗: { name: '疫苗接种', min: 95, max: 138, unit: '次' },
  训练: { name: '宠物训练', min: 158, max: 248, unit: '次' },
  体检: { name: '健康体检', min: 120, max: 188, unit: '次' },
  玩具: { name: '宠物玩具', min: 29, max: 99, unit: '套' },
  联盟: { name: '宠物联盟活动', min: 38, max: 128, unit: '次' }
}

const PICS = [
  '/images/merchants/pic1.jpg',
  '/images/merchants/pic2.jpg',
  '/images/merchants/pic3.jpg',
  '/images/merchants/pic4.jpg',
  '/images/merchants/pic5.jpg'
]

const BUSINESS_HOURS = [
  '9:00-20:00',
  '9:30-20:30',
  '10:00-21:00',
  '8:30-21:30',
  '9:00-21:30',
  '10:00-22:00',
  '24小时营业'
]

const TAG_POOL = [
  '环境幽雅',
  '专业洗护',
  '态度很好',
  '安心寄养',
  '性价比高',
  '出片率高',
  '专车接送',
  '猫咪友好',
  '预约免等',
  '持证护理师',
  '独立洗浴区',
  '透明可视',
  '口碑推荐',
  '价格透明'
]

const BRAND_PREFIXES = [
  '宠爱一生',
  '萌宠星球',
  '汪星人',
  '喵星人',
  '毛孩子',
  '伴宠之家',
  '暖暖爪印',
  '小尾巴',
  '爱宠有家',
  '宠乐汇',
  '宠悦阁',
  '瑞宠生活',
  '花瓣爪爪',
  '皮蛋萌宠',
  '麦兜宠舍',
  '森系宠屋',
  '星宠联盟',
  '拾光萌宠',
  '蓝风铃宠物',
  '向日葵宠社'
]

const BRAND_SUFFIXES = [
  '宠物生活馆',
  '宠物美容SPA',
  '寄养托管中心',
  '宠物摄影社',
  '动物医院',
  '宠物洗护驿站',
  '宠物训练营',
  '萌宠公馆',
  '宠物护理中心',
  '爱宠俱乐部'
]

// 保留原有 25 家北京商家基础信息，并补充北京市对应区县中心经纬度
const ORIGINAL_BEIJING_MERCHANTS = [
  [1, '宠爱一生宠物美容', '北京市朝阳区', 116.443108, 39.92147, '4.80', '13800138001', '9:00-20:00', 0, '洗澡,美容,接送,寄养', '专业美容,环境幽雅,态度好'],
  [2, '萌宠医疗中心', '北京市海淀区', 116.298056, 39.959912, '3.20', '13800138002', '24小时营业', 1, '疫苗,洗澡,体检', '专业医疗,服务到位,24小时接诊'],
  [3, '宠物之家寄养中心', '北京市丰台区', 116.286968, 39.858427, '2.80', '13800138003', '8:00-22:00', 2, '洗澡,美容,接送,寄养', '性价比高,环境幽雅,安心寄养'],
  [4, '汪汪乐园宠物训练', '北京市西城区', 116.365868, 39.912289, '4.70', '13800138004', '10:00-19:00', 3, '美容,接送,寄养', '专业训练,环境幽雅,服务到位'],
  [5, '喵星人生活馆', '北京市东城区', 116.416357, 39.928353, '4.60', '13800138005', '10:00-21:00', 4, '洗澡,美容,接送,寄养,疫苗', '性价比高,环境幽雅,猫咪友好'],
  [6, '宠物乐园用品店', '北京市昌平区', 116.231204, 40.22066, '4.30', '13800138006', '9:30-20:30', 0, '洗澡,美容,摄影', '专业美容,环境幽雅,态度好'],
  [7, '汪福来宠物医院', '北京市通州区', 116.656435, 39.909986, '4.90', '13800138007', '24小时营业', 1, '洗澡,美容,接送,寄养', '专业医疗,环境幽雅,口碑好'],
  [8, '宠物天堂美容SPA', '北京市大兴区', 116.341395, 39.726929, '4.70', '13800138008', '10:00-20:00', 2, '洗澡,美容,摄影', '高端SPA,环境幽雅,态度好'],
  [9, '萌宠乐园', '北京市顺义区', 116.654642, 40.130121, '3.90', '13800138009', '9:00-21:00', 3, '洗澡,美容,接送,寄养,疫苗', '服务全面,性价比高,接送方便'],
  [10, '宠物训练学院', '北京市房山区', 116.143267, 39.747672, '4.60', '13800138010', '10:00-18:00', 4, '洗澡,美容,接送,寄养,疫苗', '专业训练,耐心负责,效果好'],
  [11, '爱宠医疗', '北京市石景山区', 116.222982, 39.906611, '3.70', '13800138011', '8:30-21:30', 0, '疫苗,洗澡', '专业医疗,价格透明,态度好'],
  [12, '宠乐汇', '北京市门头沟区', 116.101719, 39.940338, '4.30', '13800138012', '10:00-20:00', 1, '洗澡,美容,摄影', '专业摄影,环境幽雅,出片率高'],
  [13, '宠物星球', '北京市密云区', 116.843177, 40.376834, '3.40', '13800138013', '9:00-21:00', 2, '摄影,寄养', '安心寄养,环境干净,性价比高'],
  [14, '宠悦阁', '北京市延庆区', 115.974981, 40.456591, '4.40', '13800138014', '10:00-20:30', 3, '洗澡,美容,摄影', '专业美容,服务到位,环境幽雅'],
  [15, '卖萌宠物生活馆', '北京市怀柔区', 116.631932, 40.316053, '4.60', '13800138015', '9:30-20:00', 4, '摄影,寄养', '专业摄影,安心寄养,态度好'],
  [16, '宠爱有家', '北京市平谷区', 117.121333, 40.140701, '4.20', '13800138016', '10:00-20:00', 0, '洗澡,美容,接送,寄养,疫苗', '一站式服务,环境幽雅,口碑好'],
  [17, '萌宠之家', '北京市顺义区', 116.662, 40.138, '4.50', '13800138017', '9:00-21:00', 1, '疫苗,洗澡', '疫苗齐全,服务到位,性价比高'],
  [18, '宠你一生', '北京市大兴区', 116.349, 39.732, '4.30', '13800138018', '10:00-20:30', 2, '洗澡,美容,接送,寄养,疫苗', '服务全面,态度好,接送方便'],
  [19, '宠物世界', '北京市昌平区', 116.238, 40.214, '4.40', '13800138019', '9:30-20:00', 3, '洗澡,美容,接送,寄养', '专业美容,安心寄养,环境干净'],
  [20, '爱宠天地', '北京市通州区', 116.662, 39.903, '4.60', '13800138020', '10:00-21:00', 4, '洗澡,美容,接送,寄养', '环境幽雅,服务到位,口碑好'],
  [21, '宠乐坊', '北京市房山区', 116.151, 39.742, '4.20', '13800138021', '9:00-20:00', 0, '摄影,寄养', '专业摄影,安心寄养,性价比高'],
  [22, '萌宠天地', '北京市石景山区', 116.218, 39.912, '4.50', '13800138022', '10:00-20:30', 1, '疫苗,洗澡', '疫苗齐全,洗护专业,态度好'],
  [23, '宠爱一生', '北京市海淀区', 116.312, 39.968, '4.80', '13800138023', '9:30-21:00', 2, '疫苗,洗澡', '专业医疗,环境幽雅,24小时接诊'],
  [24, '宠萌汇', '北京市朝阳区', 116.458, 39.929, '4.40', '13800138024', '10:00-20:00', 3, '摄影,寄养', '专业摄影,安心寄养,环境干净'],
  [25, '萌宠乐园', '北京市东城区', 116.422, 39.921, '4.30', '13800138025', '9:00-21:00', 4, '疫苗,洗澡', '洗护专业,性价比高,态度好']
]

const CITY_CONFIGS = [
  {
    city: '徐州市',
    shortName: '徐州',
    count: 60,
    phonePrefix: '138521',
    districts: [
      { name: '云龙区', lng: 117.246, lat: 34.253, streets: ['和平大道', '汉风路', '庆丰路', '昆仑大道', '津浦东路', '民祥园路'] },
      { name: '泉山区', lng: 117.185, lat: 34.262, streets: ['淮海西路', '泰山路', '大学路', '金山东路', '西安南路', '建国西路'] },
      { name: '鼓楼区', lng: 117.188, lat: 34.289, streets: ['中山北路', '民主北路', '环城路', '祥和路', '黄河北路', '奔腾大道'] },
      { name: '铜山区', lng: 117.169, lat: 34.181, streets: ['北京北路', '湘江路', '上海路', '长江路', '银山路', '泰山南路'] },
      { name: '贾汪区', lng: 117.454, lat: 34.442, streets: ['泉城路', '前委路', '将军大街', '商城路'] },
      { name: '经开区', lng: 117.289, lat: 34.274, streets: ['杨山路', '徐海路', '东湖东路', '鲲鹏路'] }
    ]
  },
  {
    city: '北京市',
    shortName: '北京',
    count: 20, // 加上原有 25 家共 45 家
    phonePrefix: '138101',
    districts: [
      { name: '朝阳区', lng: 116.462, lat: 39.926, streets: ['三里屯路', '朝阳北路', '建国路', '百子湾路', '望京街'] },
      { name: '海淀区', lng: 116.308, lat: 39.963, streets: ['中关村大街', '知春路', '学院路', '远大路'] },
      { name: '东城区', lng: 116.418, lat: 39.928, streets: ['东直门内大街', '广渠门内大街', '崇文门外大街'] },
      { name: '西城区', lng: 116.365, lat: 39.912, streets: ['西单北大街', '金融大街', '广安门内大街'] },
      { name: '丰台区', lng: 116.292, lat: 39.858, streets: ['丰台北路', '马家堡东路', '方庄路'] }
    ]
  },
  {
    city: '上海市',
    shortName: '上海',
    count: 35,
    phonePrefix: '139162',
    districts: [
      { name: '浦东新区', lng: 121.544, lat: 31.221, streets: ['张杨路', '世纪大道', '东方路', '芳甸路'] },
      { name: '静安区', lng: 121.448, lat: 31.228, streets: ['南京西路', '愚园路', '万航渡路', '江宁路'] },
      { name: '徐汇区', lng: 121.437, lat: 31.188, streets: ['漕溪北路', '衡山路', '肇嘉浜路', '虹桥路'] },
      { name: '长宁区', lng: 121.422, lat: 31.220, streets: ['延安西路', '天山路', '新华路', '定西路'] },
      { name: '黄浦区', lng: 121.484, lat: 31.231, streets: ['淮海中路', '复兴东路', '西藏南路'] }
    ]
  },
  {
    city: '南京市',
    shortName: '南京',
    count: 35,
    phonePrefix: '138514',
    districts: [
      { name: '鼓楼区', lng: 118.770, lat: 32.066, streets: ['中山北路', '汉中路', '北京西路', '草场门大街'] },
      { name: '玄武区', lng: 118.798, lat: 32.048, streets: ['龙蟠路', '珠江路', '中山东路', '玄武大道'] },
      { name: '建邺区', lng: 118.732, lat: 32.004, streets: ['江东中路', '应天大街', '奥体大街', '集庆门大街'] },
      { name: '秦淮区', lng: 118.786, lat: 32.018, streets: ['太平南路', '中华路', '洪武路', '大光路'] }
    ]
  },
  {
    city: '苏州市',
    shortName: '苏州',
    count: 30,
    phonePrefix: '139135',
    districts: [
      { name: '工业园区', lng: 120.672, lat: 31.326, streets: ['星湖街', '现代大道', '金鸡湖大道', '苏雅路'] },
      { name: '姑苏区', lng: 120.619, lat: 31.309, streets: ['观前街', '干将西路', '人民路', '十全街'] },
      { name: '虎丘区', lng: 120.553, lat: 31.298, streets: ['狮山路', '塔园路', '长江路'] },
      { name: '吴中区', lng: 120.632, lat: 31.263, streets: ['东吴北路', '宝带东路', '木渎金山路'] }
    ]
  },
  {
    city: '杭州市',
    shortName: '杭州',
    count: 30,
    phonePrefix: '138571',
    districts: [
      { name: '西湖区', lng: 120.130, lat: 30.259, streets: ['文三路', '天目山路', '紫荆花路', '古墩路'] },
      { name: '滨江区', lng: 120.212, lat: 30.208, streets: ['江南大道', '滨盛路', '闻涛路', '伟业路'] },
      { name: '拱墅区', lng: 120.142, lat: 30.319, streets: ['湖墅南路', '莫干山路', '萍水街'] },
      { name: '上城区', lng: 120.169, lat: 30.242, streets: ['解放东路', '庆春东路', '钱江路'] }
    ]
  },
  {
    city: '青岛市',
    shortName: '青岛',
    count: 25,
    phonePrefix: '138532',
    districts: [
      { name: '市南区', lng: 120.388, lat: 36.066, streets: ['香港中路', '闽江路', '南京路', '东海西路'] },
      { name: '崂山区', lng: 120.469, lat: 36.107, streets: ['深圳路', '海尔路', '香港东路', '秦岭路'] },
      { name: '市北区', lng: 120.374, lat: 36.087, streets: ['延吉路', '辽阳西路', '台柳路'] },
      { name: '黄岛区', lng: 120.197, lat: 35.960, streets: ['长江中路', '漓江西路', '香江路'] }
    ]
  },
  {
    city: '广州市',
    shortName: '广州',
    count: 25,
    phonePrefix: '138025',
    districts: [
      { name: '天河区', lng: 113.361, lat: 23.124, streets: ['天河路', '体育西路', '珠江东路', '花城大道'] },
      { name: '海珠区', lng: 113.317, lat: 23.083, streets: ['江南大道中', '新港西路', '滨江东路'] },
      { name: '越秀区', lng: 113.266, lat: 23.129, streets: ['东风中路', '中山五路', '农林下路'] }
    ]
  },
  {
    city: '深圳市',
    shortName: '深圳',
    count: 20,
    phonePrefix: '138232',
    districts: [
      { name: '南山区', lng: 113.930, lat: 22.533, streets: ['深南大道', '南海大道', '科苑南路', '海德三道'] },
      { name: '福田区', lng: 114.055, lat: 22.522, streets: ['福华三路', '深南中路', '益田路'] },
      { name: '宝安区', lng: 113.883, lat: 22.555, streets: ['宝安大道', '新湖路', '创业一路'] }
    ]
  },
  {
    city: '成都市',
    shortName: '成都',
    count: 20,
    phonePrefix: '138801',
    districts: [
      { name: '武侯区', lng: 104.043, lat: 30.642, streets: ['科华北路', '天府大道北段', '红牌楼路', '玉林南路'] },
      { name: '锦江区', lng: 104.083, lat: 30.656, streets: ['春熙路', '红星路三段', '东大街'] },
      { name: '青羊区', lng: 104.061, lat: 30.674, streets: ['光华村街', '青羊大道', '蜀都大道'] }
    ]
  }
]

function buildDataset() {
  const merchants = []
  const merchantServices = []
  let merchantId = 1
  let serviceId = 1

  const pushMerchantServices = (mId, serviceListStr) => {
    const keys = serviceListStr.split(',').filter(Boolean)
    for (const key of keys) {
      const cfg = SERVICE_CATALOG[key]
      if (!cfg) continue
      const price = randInt(cfg.min, cfg.max)
      merchantServices.push([serviceId++, mId, cfg.name, price.toFixed(2), cfg.unit])
    }
  }

  // 1. 原有 25 家北京商家
  for (const item of ORIGINAL_BEIJING_MERCHANTS) {
    const [origId, name, address, lng, lat, rating, phone, hours, picIdx, serviceStr, tagStr] = item
    const id = merchantId++
    merchants.push([
      id,
      name,
      '北京市',
      address,
      lng.toFixed(6),
      lat.toFixed(6),
      rating,
      phone,
      hours,
      PICS[picIdx],
      serviceStr,
      tagStr
    ])
    pushMerchantServices(id, serviceStr)
    if (origId !== id) {
      throw new Error(`Unexpected id sequence at ${origId}`)
    }
  }

  // 2. 批量生成 10 个城市商家（共补充 300 家，总计 325 家）
  const baseServices = ['洗澡', '美容', '寄养', '摄影', '接送', '疫苗', '训练', '玩具', '联盟']

  for (const cfg of CITY_CONFIGS) {
    for (let i = 0; i < cfg.count; i++) {
      const district = cfg.districts[i % cfg.districts.length]
      const street = pickOne(district.streets)
      const doorNo = randInt(12, 398)
      const prefix = BRAND_PREFIXES[(merchantId + i) % BRAND_PREFIXES.length]
      const suffix = BRAND_SUFFIXES[(i * 3 + merchantId) % BRAND_SUFFIXES.length]
      const branchTag = i >= BRAND_PREFIXES.length ? `(${district.name}店)` : ''
      const name = `${cfg.shortName}${prefix}${suffix}${branchTag}`
      const address = `${cfg.city}${district.name}${street}${doorNo}号`

      // 在区县中心坐标周围合理分散（约 0.5km ~ 3km）
      const lng = +(district.lng + (rng() - 0.5) * 0.045).toFixed(6)
      const lat = +(district.lat + (rng() - 0.5) * 0.035).toFixed(6)

      const rating = (3.8 + rng() * 1.2).toFixed(2)
      const phoneTail = String(10000 + merchantId * 17 + i).slice(-5)
      const phone = `${cfg.phonePrefix}${phoneTail}`
      const hours = pickOne(BUSINESS_HOURS)
      const pic = PICS[(merchantId - 1) % PICS.length]

      const pickedServices = pickMany(baseServices, 3, 5)
      const serviceStr = pickedServices.join(',')
      const tagStr = [
        `${district.name}优选`,
        ...pickMany(TAG_POOL, 2, 2)
      ].join(',')

      const id = merchantId++
      merchants.push([
        id,
        name,
        cfg.city,
        address,
        lng.toFixed(6),
        lat.toFixed(6),
        rating,
        phone,
        hours,
        pic,
        serviceStr,
        tagStr
      ])
      pushMerchantServices(id, serviceStr)
    }
  }

  return { merchants, merchantServices }
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    database: process.env.DB_DATABASE,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
  })

  try {
    // 若数据库中的 merchants 尚未包含 lng/lat 列，先平滑补齐列
    const [lngCols] = await conn.query("SHOW COLUMNS FROM merchants LIKE 'lng'")
    if (lngCols.length === 0) {
      await conn.query(
        "ALTER TABLE merchants ADD COLUMN `lng` decimal(10,6) DEFAULT NULL COMMENT '经度' AFTER `address`, ADD COLUMN `lat` decimal(10,6) DEFAULT NULL COMMENT '纬度' AFTER `lng`"
      )
      console.log('Added lng/lat columns to merchants table.')
    }

    const { merchants, merchantServices } = buildDataset()
    console.log(`Prepared ${merchants.length} merchants and ${merchantServices.length} merchant_service rows.`)

    await conn.beginTransaction()
    await conn.query('SET FOREIGN_KEY_CHECKS = 0')
    await conn.query('TRUNCATE TABLE merchant_service')
    await conn.query('TRUNCATE TABLE merchants')

    const chunkSize = 100
    for (let i = 0; i < merchants.length; i += chunkSize) {
      const chunk = merchants.slice(i, i + chunkSize)
      await conn.query(
        'INSERT INTO merchants (merchant_id, merchant_name, city, address, lng, lat, rating, phone, bussiness_hours, pic, service, tag) VALUES ?',
        [chunk]
      )
    }

    for (let i = 0; i < merchantServices.length; i += chunkSize) {
      const chunk = merchantServices.slice(i, i + chunkSize)
      await conn.query(
        'INSERT INTO merchant_service (id, merchant_id, service_name, service_price, service_unit) VALUES ?',
        [chunk]
      )
    }

    await conn.query('SET FOREIGN_KEY_CHECKS = 1')
    await conn.commit()

    const [summary] = await conn.query(
      'SELECT city, COUNT(*) AS cnt FROM merchants GROUP BY city ORDER BY cnt DESC'
    )
    console.table(summary)
  } catch (err) {
    await conn.rollback()
    console.error('Seed merchants failed:', err)
    process.exitCode = 1
  } finally {
    await conn.end()
  }
}

main()
