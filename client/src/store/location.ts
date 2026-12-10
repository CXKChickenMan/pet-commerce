import { ref } from 'vue'
import { defineStore } from 'pinia'
import { get } from '@/utils/http'

// localStorage 持久化的键名（刷新页面后仍能恢复上次选中的城市与坐标）
const STORAGE_CITY_KEY = 'selected_city'
const STORAGE_LNG_KEY = 'selected_lng'
const STORAGE_LAT_KEY = 'selected_lat'
const STORAGE_ADDRESS_KEY = 'selected_address'

// 后端 /home/cities 返回的单个已开通城市结构
export interface OpenCityItem {
  city: string  // 城市名（如 "徐州市"）
  count: number // 该城市下的商家数量
}

// 从 localStorage 读取数字类型的坐标；不存在或非法时返回 null
function readNumberStorage(key: string): number | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  const num = Number(raw)
  return Number.isFinite(num) ? num : null
}

// 全局定位与城市状态仓库（首页、商家列表、城市选择弹窗共用）
export const useLocationStore = defineStore('location', () => {
  // 当前生效的城市名；空字符串代表“全部城市”（不按城市筛选）
  const currentCity = ref<string>(localStorage.getItem(STORAGE_CITY_KEY) || '')
  // 浏览器自动定位识别出的城市名（仅展示用，不覆盖用户手动切换的 currentCity）
  const locatedCity = ref<string>('')
  // 当前生效位置的经度与纬度（GCJ-02 坐标系），用于算商家距离和按距离排序
  const lng = ref<number | null>(readNumberStorage(STORAGE_LNG_KEY))
  const lat = ref<number | null>(readNumberStorage(STORAGE_LAT_KEY))
  // 手动搜索选中的具体地点名（如 "云龙万达广场"），用于顶部定位栏展示
  const addressName = ref<string>(localStorage.getItem(STORAGE_ADDRESS_KEY) || '')
  // 后端已开通服务的城市列表缓存
  const openCities = ref<OpenCityItem[]>([])

  /**
   * 切换当前城市，并同步更新经纬度、地点名与 localStorage 缓存
   * @param city 目标城市名（传 '全部' 或 '全部城市' 表示查看全国商家）
   * @param options 可选的精确坐标与地点名（自动定位或手动选址时传入；纯切城市时不传）
   */
  function setCity(
    city: string,
    options?: { lng?: number | null; lat?: number | null; addressName?: string }
  ) {
    // 统一将“全部/全部城市”归一化为空字符串
    const normalized = city === '全部' || city === '全部城市' ? '' : city.trim()
    currentCity.value = normalized
    if (normalized) {
      localStorage.setItem(STORAGE_CITY_KEY, normalized)
    } else {
      localStorage.removeItem(STORAGE_CITY_KEY)
    }

    // 如果传了有效经纬度（自动定位 / 搜具体地址），则同时保存坐标和地点名
    if (options && typeof options.lng === 'number' && typeof options.lat === 'number') {
      lng.value = options.lng
      lat.value = options.lat
      addressName.value = options.addressName?.trim() || ''
      localStorage.setItem(STORAGE_LNG_KEY, String(options.lng))
      localStorage.setItem(STORAGE_LAT_KEY, String(options.lat))
      if (addressName.value) {
        localStorage.setItem(STORAGE_ADDRESS_KEY, addressName.value)
      } else {
        localStorage.removeItem(STORAGE_ADDRESS_KEY)
      }
    } else {
      // 纯切换城市时清理旧坐标与地址名，避免跨城市距离错位
      lng.value = null
      lat.value = null
      addressName.value = ''
      localStorage.removeItem(STORAGE_LNG_KEY)
      localStorage.removeItem(STORAGE_LAT_KEY)
      localStorage.removeItem(STORAGE_ADDRESS_KEY)
    }
  }

  // 记录浏览器自动定位得到的城市名
  function setLocatedCity(city: string) {
    locatedCity.value = city.trim()
  }

  // 请求后端接口，拉取已开通服务的城市及各城市商家数量
  async function fetchOpenCities() {
    try {
      const data = await get<{ cities: OpenCityItem[] }>('/home/cities')
      openCities.value = data.cities || []
    } catch (err) {
      console.error('获取已开通城市失败', err)
    }
  }

  return {
    currentCity,
    locatedCity,
    lng,
    lat,
    addressName,
    openCities,
    setCity,
    setLocatedCity,
    fetchOpenCities
  }
})
