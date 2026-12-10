<template>
  <div class="order-create">
    <PageHeader title="订单结算" />
    <!-- 收货地址 -->
    <div class="address-section" @click="chooseAddress">
      <div class="address-content" v-if="address?.name">
        <div class="user-info">
          <span class="name">{{ address.name }}</span>
          <span class="phone">{{ address.phone }}</span>
        </div>
        <div class="address-detail">
          {{ address.province }}{{ address.city }}{{ address.district }}{{ address.detail }}
        </div>
      </div>
      <div class="no-address" v-else>
        <span>请选择收货地址</span>
      </div>
      <van-icon name="arrow" size="18" color="#999" />
    </div>

    <!-- 商品列表 -->
    <div class="goods-section">
      <div class="section-title">商品信息</div>
      <div class="goods-list">
        <div
          class="goods-item"
          v-for="(item, index) in selPro"
          :key="`${item.product_id}-${index}`"
        >
          <img class="goods-img" :src="item.main_pic" :alt="item.name" />
          <div class="goods-info">
            <div class="goods-name">{{ item.name }}</div>
            <div class="goods-spec">{{ item.spec || '默认规格' }}</div>
            <div class="price-quantity">
              <span class="price">￥{{ item.price }}</span>
              <span class="quantity">×{{ item.count }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 配送方式 -->
    <div class="delivery-section">
      <div class="section-title">配送方式</div>
      <div class="delivery-options">
        <div class="delivery-item">
          <span>快递配送</span>
          <span class="delivery-free">免运费</span>
        </div>
      </div>
    </div>

    <!-- 订单备注 -->
    <!-- 金额明细 -->
    <div class="amount-section">
      <div class="amount-item">
        <span>商品金额</span>
        <span>￥{{ totalPrice }}</span>
      </div>
      <div class="amount-item">
        <span>运费</span>
        <span>￥0.00</span>
      </div>
      <div class="amount-item total">
        <span>实付金额</span>
        <span class="price">￥{{ totalPrice }}</span>
      </div>
    </div>

    <!-- 底部结算 -->
    <div class="settlement-bar">
      <div class="total-info">
        <span>合计：</span>
        <span class="price">￥{{ totalPrice }}</span>
      </div>
      <div class="submit-btn" :class="{ disabled: submitting }" @click="submitOrder">
        {{ submitting ? '提交中...' : '提交订单' }}
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRoute, useRouter } from 'vue-router'
import { get, post } from '@/utils/http'
import { useAddressStore } from '@/store/address'
import { toast } from '@/utils/feedback'
import type { AddressItem, OrderProductItem, OrderRecord } from '@/types'

const route = useRoute()
const router = useRouter()
const addressStore = useAddressStore()

const address = ref<AddressItem>({} as AddressItem)
const selPro = ref<OrderProductItem[]>([])
const mode = ref<'cart' | 'direct'>('cart')
const submitting = ref<boolean>(false)

const getAddress = async () => {
  // 若从地址选择页返回，优先使用 Pinia 中刚选中的地址并清空临时状态
  if (addressStore.selectedAddress) {
    address.value = addressStore.selectedAddress
    addressStore.clearSelectedAddress()
    return
  }
  try {
    const result = await get<AddressItem[]>('/address')
    const defaultAddr = (result || []).find((item) => item.is_default) || (result || [])[0]
    if (defaultAddr) {
      address.value = defaultAddr
    }
  } catch (error) {
    console.log(error)
  }
}

onMounted(() => {
  getAddress()
  const rawMode = route.query.mode ? String(route.query.mode) : 'cart'
  mode.value = rawMode === 'direct' ? 'direct' : 'cart'

  const rawSelPro = route.query.selPro ? String(route.query.selPro) : ''
  if (rawSelPro) {
    try {
      selPro.value = JSON.parse(rawSelPro) as OrderProductItem[]
    } catch (error) {
      console.error('解析结算商品失败', error)
    }
  }
})

const chooseAddress = () => {
  router.push({
    path: '/address',
    query: { flag: '1' }
  })
}

// 计算预估总价（最终实付金额以 POST /order 服务端算价为准）
const totalPrice = computed<string>(() => {
  let totalCents = 0
  selPro.value.forEach((item) => {
    totalCents += Math.round(Number(item.price) * 100) * Number(item.count)
  })
  return (totalCents / 100).toFixed(2)
})

// 调用 POST /order 创建真实订单（支持购物车 cart_ids 与立即购买 item 双模式）
const submitOrder = async () => {
  if (submitting.value) return
  if (!address.value?.id) {
    toast('请先选择收货地址')
    return
  }
  if (selPro.value.length === 0) {
    toast('没有可结算的商品')
    return
  }

  submitting.value = true
  try {
    let payload: Record<string, any>
    if (mode.value === 'direct') {
      const first = selPro.value[0]
      payload = {
        address_id: address.value.id,
        item: {
          product_id: first.product_id,
          spec_ids: first.spec_ids || [],
          quantity: Number(first.count)
        }
      }
    } else {
      const cartIds = selPro.value
        .map((item) => item.cart_id)
        .filter((id): id is number => Boolean(id))
      payload = {
        address_id: address.value.id,
        cart_ids: cartIds
      }
    }

    const res = await post<OrderRecord>('/order', payload)
    toast('下单成功')
    router.replace({
      path: '/order-detail',
      query: { order_no: res.order_no }
    })
  } catch (error) {
    console.error('下单失败', error)
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.order-create {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 140rpx;

  .address-section {
    background-color: #fff;
    display: flex;
    align-items: center;
    padding: 30rpx;
    margin-bottom: 20rpx;
    cursor: pointer;

    .address-content {
      flex: 1;

      .user-info {
        margin-bottom: 10rpx;

        .name {
          font-size: 32rpx;
          color: #333;
          margin-right: 20rpx;
        }

        .phone {
          font-size: 28rpx;
          color: #666;
        }
      }

      .address-detail {
        font-size: 28rpx;
        color: #666;
      }
    }

    .no-address {
      flex: 1;
      font-size: 28rpx;
      color: #999;
    }
  }

  .goods-section {
    background-color: #fff;
    padding: 30rpx;
    margin-bottom: 20rpx;

    .section-title {
      font-size: 30rpx;
      color: #333;
      margin-bottom: 20rpx;
    }

    .goods-list {
      .goods-item {
        display: flex;
        margin-bottom: 30rpx;

        .goods-img {
          width: 160rpx;
          height: 160rpx;
          object-fit: cover;
          border-radius: 12rpx;
          margin-right: 20rpx;
        }

        .goods-info {
          flex: 1;

          .goods-name {
            font-size: 28rpx;
            color: #333;
            margin-bottom: 10rpx;
          }

          .goods-spec {
            font-size: 24rpx;
            color: #999;
            margin-bottom: 20rpx;
          }

          .price-quantity {
            display: flex;
            justify-content: space-between;
            align-items: center;

            .price {
              color: #ff4d4f;
              font-size: 32rpx;
              font-weight: bold;
            }

            .quantity {
              font-size: 26rpx;
              color: #999;
            }
          }
        }
      }
    }
  }

  .delivery-section {
    background-color: #fff;
    padding: 30rpx;
    margin-bottom: 20rpx;

    .section-title {
      font-size: 30rpx;
      color: #333;
      margin-bottom: 20rpx;
    }

    .delivery-options {
      .delivery-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20rpx 0;
        font-size: 28rpx;
        color: #333;

        .delivery-free {
          color: #999;
        }
      }
    }
  }

  .amount-section {
    background-color: #fff;
    padding: 30rpx;
    margin-bottom: 20rpx;

    .amount-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20rpx;
      font-size: 28rpx;
      color: #666;

      &.total {
        border-top: 2rpx solid #f5f5f5;
        margin-top: 20rpx;
        padding-top: 20rpx;
        color: #333;
        font-size: 30rpx;

        .price {
          color: #ff4d4f;
          font-size: 36rpx;
          font-weight: bold;
        }
      }
    }
  }

  .settlement-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    max-width: 750px;
    margin: 0 auto;
    height: 110rpx;
    padding: 0 24rpx;
    background-color: #fff;
    display: flex;
    align-items: center;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.1);

    .total-info {
      flex: 1;
      font-size: 28rpx;
      color: #333;

      .price {
        color: #ff4d4f;
        font-size: 36rpx;
        font-weight: bold;
      }
    }

    .submit-btn {
      width: 240rpx;
      height: 80rpx;
      background-color: #ffce2c;
      color: #fff;
      border-radius: 40rpx;
      text-align: center;
      line-height: 80rpx;
      font-size: 28rpx;
      cursor: pointer;

      &.disabled {
        opacity: 0.6;
        pointer-events: none;
      }
    }
  }
}
</style>
