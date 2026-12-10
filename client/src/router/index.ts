import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import TabLayout from '@/layouts/TabLayout.vue'
import { getStorage } from '@/utils/storage'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: TabLayout,
    redirect: '/index',
    children: [
      {
        path: 'index',
        name: 'Index',
        component: () => import('@/views/IndexView.vue'),
        meta: { title: '首页' }
      },
      {
        path: 'selected',
        name: 'Selected',
        component: () => import('@/views/SelectedView.vue'),
        meta: { title: '精选' }
      },
      {
        path: 'cart',
        name: 'Cart',
        component: () => import('@/views/CartView.vue'),
        meta: { title: '购物车' }
      },
      {
        path: 'me',
        name: 'Me',
        component: () => import('@/views/MeView.vue'),
        meta: { title: '我的' }
      }
    ]
  },
  {
    path: '/service',
    redirect: '/index'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/product-detail',
    name: 'ProductDetail',
    component: () => import('@/views/ProductDetailView.vue'),
    meta: { title: '商品详情' }
  },
  {
    path: '/address',
    name: 'Address',
    component: () => import('@/views/AddressView.vue'),
    meta: { title: '地址管理', requiresAuth: true }
  },
  {
    path: '/merchant',
    name: 'Merchant',
    component: () => import('@/views/MerchantView.vue'),
    meta: { title: '商家列表' }
  },
  {
    path: '/merchant-detail',
    name: 'MerchantDetail',
    component: () => import('@/views/MerchantDetailView.vue'),
    meta: { title: '商家详情' }
  },
  {
    path: '/order',
    name: 'Order',
    component: () => import('@/views/OrderView.vue'),
    meta: { title: '订单结算', requiresAuth: true }
  },
  {
    path: '/orders',
    name: 'Orders',
    component: () => import('@/views/OrderListView.vue'),
    meta: { title: '我的订单', requiresAuth: true }
  },
  {
    path: '/order-detail',
    name: 'OrderDetail',
    component: () => import('@/views/OrderDetailView.vue'),
    meta: { title: '订单详情', requiresAuth: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由前置守卫：需要登录的页面若本地无 accessToken 则跳登录页
router.beforeEach((to) => {
  if (to.meta?.requiresAuth) {
    const accessToken = getStorage<string>('accessToken', '')
    if (!accessToken) {
      return '/login'
    }
  }
  return true
})

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = String(to.meta.title)
  }
})

export default router
