import { get } from '@/utils/http'

export interface RegeoResult {
  city: string
  lng: number
  lat: number
}

export interface AddressTip {
  id: string
  name: string
  district: string
  address: string
  city: string
  lng: number
  lat: number
}

/**
 * 通过后端代理调用高德逆地理编码接口，返回城市名与转换为 GCJ-02 后的经纬度
 */
export const reverseCode = async (longitude: number, latitude: number): Promise<RegeoResult> => {
  if (typeof longitude !== 'number' || typeof latitude !== 'number') {
    throw new Error('经纬度必须为数字')
  }

  return await get<RegeoResult>('/home/regeo', {
    lng: longitude,
    lat: latitude
  })
}

/**
 * 通过后端代理调用高德输入提示接口搜索真实地点与经纬度（GCJ-02）
 */
export const searchAddressTips = async (keywords: string, city?: string): Promise<AddressTip[]> => {
  const trimmed = keywords.trim()
  if (!trimmed) {
    return []
  }

  const data = await get<{ tips: AddressTip[] }>('/home/tips', {
    keywords: trimmed,
    city: city || ''
  })
  return Array.isArray(data?.tips) ? data.tips : []
}

/**
 * 格式化后端返回的球面距离（米）
 */
export const formatDistance = (meters?: number | null): string => {
  if (meters === undefined || meters === null) {
    return ''
  }
  const value = Number(meters)
  if (!Number.isFinite(value) || value < 0) {
    return ''
  }
  if (value < 1000) {
    return `${Math.round(value)}m`
  }
  return `${(value / 1000).toFixed(1)}km`
}
