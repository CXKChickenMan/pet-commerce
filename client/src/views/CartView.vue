<template>
  <div class="cart-container">
    <van-nav-bar title="购物车" fixed placeholder :border="false" />
    <template v-if="isLoggedIn">
      <div class="cart-list" v-if="cartList.length > 0">
        <div class="cart-item" v-for="item in cartList" :key="item.cart_id">
          <div class="checkbox">
            <van-checkbox v-model="item.selected" checked-color="#ffce2c" />
          </div>
          <img class="product-img" :src="item.main_pic" :alt="item.name" />
          <div class="product-info">
            <div class="info-top">
              <div class="name-row">
                <div class="product-name">{{ item.name }}</div>
                <div class="delete-btn" @click="deleteItem(item.cart_id)">
                  <van-icon name="delete-o" size="18" color="#ff4d4f" />
                </div>
              </div>
              <div class="product-spec">{{ item.spec || '默认规格' }}</div>
            </div>
            <div class="price-quantity">
              <div class="price">￥{{ item.price }}</div>
              <div class="quantity-control">
                <van-stepper
                  v-model="item.count"
                  theme="round"
                  min="1"
                  max="99"
                  integer
                  button-size="22"
                  input-width="28"
                  @change="(val: number) => updateCount(item, val)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空购物车 -->
      <div class="empty-cart" v-else>
        <div class="empty-text">购物车空空如也~</div>
        <div class="go-shopping" @click="goShopping">去逛逛!</div>
      </div>

      <!-- 底部结算栏（停靠在 50px Tab 栏上方） -->
      <div class="settlement-bar" v-if="cartList.length > 0">
        <div class="select-all">
          <van-checkbox
            :model-value="allChecked"
            checked-color="#ffce2c"
            @click="toggleAllChecked"
          />
        </div>
        <div class="total-info">
          <div class="total-price">
            合计：<span class="price">￥{{ totalPrice }}</span>
          </div>
          <div class="total-desc">不含运费</div>
        </div>

        <div
          class="settle-btn"
          :class="{ active: selectedCount > 0 && pendingUpdateCount === 0 }"
          @click="goOrder"
        >
          {{ pendingUpdateCount > 0 ? '同步中...' : `结算(${selectedCount})` }}
        </div>
      </div>
    </template>

    <!-- 未登录引导 -->
    <div class="empty-cart" v-else>
      <div class="empty-text">登录后查看购物车</div>
      <div class="go-shopping" @click="goLogin">去登录</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { del, get, put } from '@/utils/http'
import { confirmDialog, toast } from '@/utils/feedback'
import { getStorage } from '@/utils/storage'
import type { CartItem } from '@/types'

const router = useRouter()
const isLoggedIn = ref<boolean>(false)

// 购物车数据（刷新时保留已勾选商品的选中态及尚未落库的防抖数量）
const cartList = ref<CartItem[]>([])
const getCart = async () => {
  try {
    const prevSelectedIds = new Set(
      cartList.value.filter((item) => item.selected).map((item) => item.cart_id)
    )
    const data = await get<CartItem[]>('/cart')
    cartList.value = (data || []).map((item) => ({
      ...item,
      count: pendingCounts[item.cart_id] ?? Number(item.count),
      selected: prevSelectedIds.has(item.cart_id)
    }))
  } catch (error) {
    console.error('获取失败', error)
  }
}

const refreshCartState = () => {
  const token = getStorage<string>('accessToken', '')
  isLoggedIn.value = Boolean(token)
  if (isLoggedIn.value) {
    getCart()
  } else {
    cartList.value = []
  }
}

onMounted(() => {
  refreshCartState()
})

onActivated(() => {
  refreshCartState()
})

// 修改购物车数量（按行 400ms 防抖 + 请求序号防竞态，离开页面自动 flush，同步期间拦截结算）
const debounceTimers: Record<number, ReturnType<typeof setTimeout>> = {}
const pendingCounts: Record<number, number> = {}
const latestReqSeq: Record<number, number> = {}
const pendingCartIds = ref<Record<number, boolean>>({})
const pendingUpdateCount = computed<number>(() => Object.keys(pendingCartIds.value).length)

const syncCountNow = async (cartId: number, count: number) => {
  const seq = (latestReqSeq[cartId] || 0) + 1
  latestReqSeq[cartId] = seq

  try {
    await put(`/cart/${cartId}`, { count })
  } catch {
    // 失败时仅当仍为最新一次请求，才刷新列表还原真实数量
    if (latestReqSeq[cartId] === seq) {
      getCart()
    }
  } finally {
    // 仅当没有更新的防抖定时器或更新的请求时，才释放该行的同步中标记
    if (latestReqSeq[cartId] === seq && !debounceTimers[cartId]) {
      delete pendingCartIds.value[cartId]
    }
  }
}

const updateCount = (item: CartItem, val: number) => {
  const cartId = item.cart_id
  const nextCount = Number(val)
  pendingCartIds.value[cartId] = true
  pendingCounts[cartId] = nextCount

  if (debounceTimers[cartId]) {
    clearTimeout(debounceTimers[cartId])
  }

  debounceTimers[cartId] = setTimeout(() => {
    delete debounceTimers[cartId]
    delete pendingCounts[cartId]
    syncCountNow(cartId, nextCount)
  }, 400)
}

// 页面切换或卸载前立即提交尚未触发的防抖修改，避免丢失最后一次数量变更
const flushPendingUpdates = () => {
  Object.keys(debounceTimers).forEach((rawId) => {
    const cartId = Number(rawId)
    clearTimeout(debounceTimers[cartId])
    delete debounceTimers[cartId]
    const count = pendingCounts[cartId]
    delete pendingCounts[cartId]
    if (typeof count === 'number') {
      syncCountNow(cartId, count)
    }
  })
}

onDeactivated(flushPendingUpdates)
onBeforeUnmount(flushPendingUpdates)

// 计算总价（单价 * 数量）
const totalPrice = computed<string>(() => {
  let totalCents = 0
  for (const item of cartList.value) {
    if (item.selected) {
      totalCents += Math.round(Number(item.price) * 100) * Number(item.count)
    }
  }
  return (totalCents / 100).toFixed(2)
})

// 计算选中商品条目数
const selectedCount = computed<number>(() => {
  return cartList.value.filter((item) => item.selected).length
})

// 全选功能
const allChecked = ref<boolean>(false)
watch(
  cartList,
  () => {
    if (cartList.value.length === 0) {
      allChecked.value = false
      return
    }
    allChecked.value = cartList.value.length === selectedCount.value
  },
  { deep: true }
)

const toggleAllChecked = () => {
  const next = !allChecked.value
  cartList.value.forEach((item) => {
    item.selected = next
  })
}

// 删除购物车商品（DELETE /cart/:cart_id）
const deleteItem = async (cart_id: number) => {
  const confirmed = await confirmDialog('提示', '确定要删除此商品吗?')
  if (!confirmed) return
  try {
    await del(`/cart/${cart_id}`)
    toast('删除成功')
    getCart()
  } catch (error) {
    console.error('删除商品失败', error)
  }
}

const selPro = computed<CartItem[]>(() => {
  return cartList.value.filter((item) => item.selected)
})

const goOrder = () => {
  if (pendingUpdateCount.value > 0) {
    toast('正在同步数量，请稍候')
    return
  }
  if (selectedCount.value) {
    router.push({
      path: '/order',
      query: { mode: 'cart', selPro: JSON.stringify(selPro.value) }
    })
  }
}

const goShopping = () => {
  router.push('/selected')
}

const goLogin = () => {
  router.push('/login')
}
</script>

<style lang="scss" scoped>
.cart-container {
  box-sizing: border-box;
  background-color: #f8f8f8;
  padding-bottom: 120rpx;
  min-height: calc(100vh - 50px);

  :deep(.van-nav-bar) {
    background-color: $uni-color-primary;
  }

  :deep(.van-nav-bar__title) {
    color: #222;
    font-weight: 600;
  }

  :deep(.van-nav-bar--fixed) {
    max-width: 750px;
    left: 50%;
    transform: translateX(-50%);
  }

  .cart-list {
    padding: 20rpx;

    .cart-item {
      background-color: #fff;
      display: flex;
      align-items: center;
      padding: 20rpx;
      margin-bottom: 20rpx;
      border-radius: 12rpx;

      .checkbox {
        margin-right: 20rpx;
      }

      .product-img {
        width: 160rpx;
        height: 160rpx;
        flex-shrink: 0;
        object-fit: cover;
        border-radius: 10rpx;
        margin-right: 20rpx;
      }

      .product-info {
        flex: 1;
        min-width: 0;
        min-height: 160rpx;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .info-top {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .name-row {
          width: 100%;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12rpx;
          margin-bottom: 10rpx;
        }

        .product-name {
          flex: 1;
          min-width: 0;
          font-size: 28rpx;
          font-weight: 500;
          color: #222;
          line-height: 38rpx;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .delete-btn {
          flex-shrink: 0;
          padding: 4rpx 6rpx;
          margin-right: -6rpx;
          border-radius: 8rpx;
          cursor: pointer;

          &:active {
            background-color: rgba(255, 77, 79, 0.1);
          }
        }

        .product-spec {
          display: inline-block;
          padding: 4rpx 14rpx;
          border-radius: 8rpx;
          background-color: #f5f5f5;
          font-size: 22rpx;
          color: #888;
        }

        .price-quantity {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 12rpx;

          .price {
            color: #ff4d4f;
            font-size: 32rpx;
            font-weight: bold;
          }

          .quantity-control {
            --van-stepper-button-round-theme-color: #ffce2c;

            :deep(.van-stepper--round .van-stepper__plus) {
              color: #222;
            }

            :deep(.van-stepper--round .van-stepper__minus) {
              color: #666;
              border-color: #ddd;
            }
          }
        }
      }
    }
  }

  .empty-cart {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 200rpx;

    .empty-text {
      font-size: 28rpx;
      color: #999;
      margin-bottom: 40rpx;
    }

    .go-shopping {
      width: 240rpx;
      height: 80rpx;
      background-color: #ffce2c;
      color: #fff;
      border-radius: 40rpx;
      font-size: 28rpx;
      text-align: center;
      line-height: 80rpx;
      cursor: pointer;
    }
  }

  .settlement-bar {
    position: fixed;
    bottom: 50px;
    left: 0;
    right: 0;
    max-width: 750px;
    margin: 0 auto;
    z-index: 20;
    height: 100rpx;
    background-color: #fff;
    display: flex;
    align-items: center;
    padding: 0 20rpx;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);

    .select-all {
      margin-right: 20rpx;
    }

    .total-info {
      flex: 1;

      .total-price {
        font-size: 28rpx;
        color: #333;

        .price {
          color: #ff4d4f;
          font-size: 36rpx;
          font-weight: bold;
        }
      }

      .total-desc {
        font-size: 24rpx;
        color: #999;
      }
    }

    .settle-btn {
      width: 200rpx;
      height: 80rpx;
      background-color: #ddd;
      color: #fff;
      border-radius: 40rpx;
      text-align: center;
      line-height: 80rpx;
      font-size: 28rpx;
      cursor: pointer;

      &.active {
        background-color: #ffce2c !important;
      }
    }
  }
}
</style>
