/**
 * 浏览器本地存储工具（替代 uni.setStorageSync / getStorageSync / clearStorageSync）
 */
export function setStorage<T>(key: string, value: T): void {
  try {
    // 字符串直接存，对象/数组序列化为 JSON 字符串
    const serialized = typeof value === 'string' ? value : JSON.stringify(value)
    localStorage.setItem(key, serialized)
  } catch (err) {
    console.error('写入本地存储失败', key, err)
  }
}

export function getStorage<T = any>(key: string, fallback: T = '' as unknown as T): T {
  const raw = localStorage.getItem(key)
  if (raw === null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    // 非 JSON 纯字符串直接返回
    return raw as unknown as T
  }
}

export function removeStorage(key: string): void {
  localStorage.removeItem(key)
}

export function clearStorage(): void {
  localStorage.clear()
}
