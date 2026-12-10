import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { getStorage } from '@/utils/storage'
import { toast } from '@/utils/feedback'

// 若 VITE_API_BASE_URL 配置了独立域名（跨域部署），提取其 origin 用于补全相对图片路径
const getCrossOriginAssetOrigin = (): string => {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim()
  if (/^https?:\/\//i.test(configured)) {
    try {
      return new URL(configured).origin
    } catch {
      return ''
    }
  }
  return ''
}

const ASSET_ORIGIN = getCrossOriginAssetOrigin()

// 仅在独立域名部署时，将后端返回的 /images/... 相对路径补全为完整地址；同源或代理模式保持相对路径
const resolveMediaUrls = (value: any): any => {
  if (!ASSET_ORIGIN || value === null || value === undefined) {
    return value
  }
  if (typeof value === 'string') {
    return value.startsWith('/images/') ? `${ASSET_ORIGIN}${value}` : value
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveMediaUrls(item))
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, any>
    const result: Record<string, any> = {}
    for (const key of Object.keys(obj)) {
      result[key] = resolveMediaUrls(obj[key])
    }
    return result
  }
  return value
}

// 请求拦截器：自动携带本地存储中的 accessToken
export const requestInterceptor = (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
  const accessToken = getStorage<string>('accessToken', '')
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }
  return config
}

// 响应转换：放行 2xx（含 200 和 201），解包后端统一的 data.data
export const transformResponse = (res: AxiosResponse<any>) => {
  if (res.status < 200 || res.status >= 300) {
    toast(res.data?.message || '请求失败')
    return Promise.reject(new Error(res.data?.message || '请求失败'))
  }
  if (!res.data?.success) {
    const msg = res.data?.message || '请求失败'
    toast(msg)
    return Promise.reject(new Error(msg))
  }
  return resolveMediaUrls(res.data?.data)
}
