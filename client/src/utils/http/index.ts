import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { requestInterceptor, transformResponse } from './interceptors'
import { getStorage, removeStorage, setStorage } from '@/utils/storage'
import { toast } from '@/utils/feedback'
import router from '@/router'

const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

// 创建 Axios 实例
const service = axios.create({
  baseURL,
  timeout: 10000
})

// 挂载请求拦截器
service.interceptors.request.use(requestInterceptor, (error) => Promise.reject(error))

// 401 无感刷新锁与等待队列（避免并发请求同时到期时重复调用 /auth/refresh）
let isRefreshing = false
let pendingQueue: Array<{
  resolve: (newToken: string) => void
  reject: (err: any) => void
}> = []

// 清空本地登录态并跳转登录页
const clearAuthAndRedirect = () => {
  removeStorage('accessToken')
  removeStorage('refreshToken')
  removeStorage('user')
  if (router.currentRoute.value.path !== '/login') {
    router.push('/login')
  }
}

// 冲洗等待队列：刷新成功传新 token 重放，失败则全部拒绝
const flushPendingQueue = (error: any, newToken = '') => {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error)
    } else {
      resolve(newToken)
    }
  })
  pendingQueue = []
}

// 挂载响应拦截器：兼容 200/201，遇到 401 自动用 refreshToken 刷新并重放请求
service.interceptors.response.use(
  (response) => transformResponse(response),
  async (error: AxiosError<any>) => {
    const originalConfig = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    const status = error.response?.status
    const url = originalConfig?.url || ''

    // 仅当状态为 401、请求未重试过、且不是刷新/退出接口本身时，才尝试刷新 Token
    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !url.includes('/auth/refresh') &&
      !url.includes('/auth/logout')
    ) {
      const refreshToken = getStorage<string>('refreshToken', '')
      if (!refreshToken) {
        clearAuthAndRedirect()
        toast(error.response?.data?.message || '请先登录')
        return Promise.reject(error)
      }

      // 若已有刷新请求在进行中，将当前请求挂起排队
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (newToken: string) => {
              originalConfig._retry = true
              originalConfig.headers.set('Authorization', `Bearer ${newToken}`)
              resolve(service(originalConfig))
            },
            reject
          })
        })
      }

      originalConfig._retry = true
      isRefreshing = true
      const requestedRefreshToken = refreshToken

      try {
        // 使用裸 axios 调用刷新接口，设置 10 秒超时避免挂起排队请求
        const refreshRes = await axios.post(
          `${baseURL}/auth/refresh`,
          { refreshToken: requestedRefreshToken },
          { timeout: 10000 }
        )
        const newAccessToken: string | undefined = refreshRes.data?.data?.accessToken
        if (!newAccessToken) {
          throw new Error('刷新令牌未返回 accessToken')
        }

        // 核对发起刷新时的会话是否仍未退出或切换，防止退出后令牌被回写复活
        if (getStorage<string>('refreshToken', '') !== requestedRefreshToken) {
          throw new Error('登录状态已变更')
        }

        setStorage('accessToken', newAccessToken)
        flushPendingQueue(null, newAccessToken)

        originalConfig.headers.set('Authorization', `Bearer ${newAccessToken}`)
        return service(originalConfig)
      } catch (refreshError: any) {
        flushPendingQueue(refreshError)
        if (getStorage<string>('refreshToken', '') === requestedRefreshToken) {
          clearAuthAndRedirect()
          toast('登录已过期，请重新登录')
        }
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    const message = error.response?.data?.message || '请求失败'
    toast(message)
    return Promise.reject(error)
  }
)

export const get = <T = any>(url: string, params?: any): Promise<T> => {
  return service.get(url, { params }) as Promise<T>
}

export const post = <T = any>(url: string, data?: any): Promise<T> => {
  return service.post(url, data) as Promise<T>
}

export const put = <T = any>(url: string, data?: any): Promise<T> => {
  return service.put(url, data) as Promise<T>
}

export const del = <T = any>(url: string, params?: any): Promise<T> => {
  return service.delete(url, { params }) as Promise<T>
}
