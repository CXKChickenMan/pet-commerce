// 后端统一响应结构
export interface ApiResponse<T = any> {
  code: number
  message: string
  success: boolean
  data: T
}

// 统一分页元信息（与后端 utils/response.js 的 buildPagination 一致）
export interface Pagination {
  currentPage: number
  pageSize: number
  total: number
  totalPages: number
}

// 首页轮播图项
export interface BannerItem {
  url: string
}

// 首页分区导航项
export interface PartItem {
  title: string
  url: string
}

// 商家信息
export interface MerchantItem {
  merchant_id: number
  merchant_name: string
  city?: string
  pic: string
  rating: string | number
  address: string
  lng?: number | null
  lat?: number | null
  distance?: number | null
  bussiness_hours?: string
  business_hours?: string
  service?: string
  tag?: string
  phone?: string
  [key: string]: any
}

// 商家服务项
export interface MerchantServiceItem {
  id?: number
  merchant_id?: number
  service_name: string
  service_price: string | number
  service_unit?: string
  [key: string]: any
}

// 商品分类
export interface CategoryItem {
  id: number
  category_name: string
}

// 商品基础信息
export interface ProductItem {
  id: number
  name: string
  price: string | number
  o_price?: string | number
  stock?: number
  category_id?: number
  main_pic: string
  desc?: string
  [key: string]: any
}

// 商品详情轮播图
export interface ProductDetailImage {
  id?: number
  product_id?: number
  img_url: string
}

// 商品规格值
export interface SpecValueItem {
  value_id: number
  value: string
  multiple: string | number
}

// 商品规格属性组
export interface SpecGroup {
  attr_id: number
  attr_name: string
  values: SpecValueItem[]
}

// 购物车商品项
export interface CartItem {
  cart_id: number
  product_id: number
  user_id?: number
  name: string
  price: string | number
  count: number
  main_pic: string
  spec: string
  spec_ids?: string
  selected?: boolean
  [key: string]: any
}

// 收货地址
export interface AddressItem {
  id: number
  name: string
  phone: string
  province: string
  city: string
  district: string
  detail: string
  is_default: number
  user_id?: number
}

// 用户信息
export interface UserInfo {
  user_id?: number
  username?: string
  nickname?: string
  avatar?: string
  phone?: string
  hasPassword?: boolean
  [key: string]: any
}

// 登录返回结果（双 Token + 用户信息）
export interface LoginResult {
  accessToken: string
  refreshToken: string
  user: UserInfo
}

// 订单结算页商品条目
export interface OrderProductItem {
  cart_id?: number
  product_id: number
  name: string
  price: string | number
  count: number
  main_pic: string
  spec: string
  spec_ids?: number[] | string
  [key: string]: any
}

// 订单状态枚举
export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'CLOSED'

// 订单明细项（order_items 表）
export interface OrderItemRecord {
  id?: number
  order_id?: number
  product_id: number
  product_name: string
  product_image: string
  spec: string
  spec_ids: string
  unit_price: string | number
  quantity: number
  subtotal: string | number
}

// 订单主记录（orders 表）
export interface OrderRecord {
  id: number
  order_no: string
  user_id: number
  total_amount: string | number
  status: OrderStatus
  pay_provider?: string | null
  transaction_id?: string | null
  receiver_name: string
  receiver_phone: string
  receiver_address: string
  expires_at: string
  paid_at?: string | null
  closed_at?: string | null
  created_at: string
  items?: OrderItemRecord[]
}
