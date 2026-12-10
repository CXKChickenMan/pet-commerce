<template>
  <PageHeader title="订单详情" />
  <div class="order-detail-page" v-if="order">
    <!-- 状态卡片（白底清爽样式，避免与顶部黄栏撞色） -->
    <div class="status-banner" :class="`status-${order.status.toLowerCase()}`">
      <div class="status-header">
        <van-icon
          :name="order.status === 'PAID' ? 'checked' : order.status === 'PENDING' ? 'clock-o' : 'info-o'"
          size="22"
          :color="order.status === 'PAID' ? '#19be6b' : order.status === 'PENDING' ? '#ff9900' : '#666'"
        />
        <div class="status-title">{{ statusLabelMap[order.status] || order.status }}</div>
      </div>
      <div class="status-sub" v-if="order.status === 'PENDING' && remainText">
        请在 {{ remainText }} 内完成支付，超时订单将自动关闭
      </div>
      <div class="status-sub" v-else-if="order.status === 'PAID'">
        支付时间：{{ formatTime(order.paid_at) }}
      </div>
      <div class="status-sub" v-else>
        关闭时间：{{ formatTime(order.closed_at) }}
      </div>
    </div>

    <!-- 收货地址快照 -->
    <div class="section-card">
      <div class="address-row">
        <van-icon name="location-o" size="20" color="#ffce2c" />
        <div class="address-body">
          <div class="receiver">
            <span class="name">{{ order.receiver_name }}</span>
            <span class="phone">{{ order.receiver_phone }}</span>
          </div>
          <div class="addr-text">{{ order.receiver_address }}</div>
        </div>
      </div>
    </div>

    <!-- 商品明细快照 -->
    <div class="section-card">
      <div class="section-title">商品信息</div>
      <div class="goods-item" v-for="item in order.items || []" :key="item.id || item.product_id">
        <img class="goods-img" :src="item.product_image" :alt="item.product_name" />
        <div class="goods-info">
          <div class="goods-name">{{ item.product_name }}</div>
          <div class="goods-spec">{{ item.spec || '默认规格' }}</div>
          <div class="goods-price-row">
            <span class="price">￥{{ item.unit_price }}</span>
            <span class="qty">×{{ item.quantity }}（小计 ￥{{ item.subtotal }}）</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 订单元信息 -->
    <div class="section-card">
      <div class="section-title">订单信息</div>
      <div class="meta-row">
        <span>订单编号</span>
        <span>{{ order.order_no }}</span>
      </div>
      <div class="meta-row">
        <span>创建时间</span>
        <span>{{ formatTime(order.created_at) }}</span>
      </div>
      <div class="meta-row">
        <span>实付金额</span>
        <span class="amount">￥{{ order.total_amount }}</span>
      </div>
    </div>

    <!-- 待支付操作栏 -->
    <div class="bottom-bar" v-if="order.status === 'PENDING'">
      <van-button plain @click="handleCancel">取消订单</van-button>
      <van-button color="#ffce2c" :loading="paying" @click="handlePay">去支付</van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { get, post, put } from '@/utils/http'
import { confirmDialog, toast } from '@/utils/feedback'
import type { OrderRecord, OrderStatus } from '@/types'

const route = useRoute()

const statusLabelMap: Record<OrderStatus, string> = {
  PENDING: '等待支付',
  PAID: '已支付',
  CANCELLED: '订单已取消',
  CLOSED: '超时自动关闭'
}

const order = ref<OrderRecord | null>(null)
const remainText = ref<string>('')
const paying = ref<boolean>(false)
let countdownTimer: ReturnType<typeof setInterval> | null = null
let expiredRefreshTriggered = false

const formatTime = (val?: string | null) => {
  if (!val) return '-'
  return dayjs(val).format('YYYY-MM-DD HH:mm:ss')
}

// 计算待支付剩余倒计时，归零时自动刷新一次订单状态
const updateCountdown = () => {
  if (!order.value || order.value.status !== 'PENDING' || !order.value.expires_at) {
    remainText.value = ''
    return
  }
  const diffSec = Math.floor((new Date(order.value.expires_at).getTime() - Date.now()) / 1000)
  if (diffSec <= 0) {
    remainText.value = '00:00（即将自动关闭）'
    if (!expiredRefreshTriggered) {
      expiredRefreshTriggered = true
      fetchDetail()
    }
    return
  }
  const min = String(Math.floor(diffSec / 60)).padStart(2, '0')
  const sec = String(diffSec % 60).padStart(2, '0')
  remainText.value = `${min}:${sec}`
}

const fetchDetail = async () => {
  const orderNo = route.query.order_no ? String(route.query.order_no) : ''
  if (!orderNo) return
  try {
    const data = await get<OrderRecord>(`/order/${orderNo}`)
    order.value = data
    if (data?.status === 'PENDING' && data?.expires_at) {
      expiredRefreshTriggered = new Date(data.expires_at).getTime() <= Date.now()
    }
    updateCountdown()
  } catch (error) {
    console.error('获取订单详情失败', error)
  }
}

const handleCancel = async () => {
  if (!order.value) return
  const confirmed = await confirmDialog('提示', '确定要取消该订单吗？')
  if (!confirmed) return
  try {
    await put(`/order/${order.value.order_no}/cancel`)
    toast('订单已取消')
    fetchDetail()
  } catch (error) {
    console.error('取消订单失败', error)
  }
}

// 发起微信 H5 支付（POST /payment/create，仅传 order_no，金额由后端查库决定）
const handlePay = async () => {
  if (!order.value || paying.value) return
  paying.value = true
  try {
    const data = await post<{ order_no: string; h5_url?: string }>('/payment/create', {
      order_no: order.value.order_no
    })
    if (data?.h5_url) {
      window.location.href = data.h5_url
      return
    }
    toast('未获取到支付链接，请稍后重试')
  } catch (error) {
    console.error('发起支付失败', error)
  } finally {
    paying.value = false
  }
}

const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible' && order.value?.status === 'PENDING') {
    fetchDetail()
  }
}

onMounted(() => {
  fetchDetail()
  countdownTimer = setInterval(updateCountdown, 1000)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<style lang="scss" scoped>
.order-detail-page {
  box-sizing: border-box;
  min-height: calc(100vh - 46px);
  background-color: #f5f5f5;
  padding-top: 1px;
  padding-bottom: 130rpx;

  .status-banner {
    background-color: #fff;
    margin: 20rpx;
    border-radius: 16rpx;
    padding: 30rpx 26rpx;

    .status-header {
      display: flex;
      align-items: center;
      gap: 12rpx;
      margin-bottom: 10rpx;
    }

    .status-title {
      font-size: 34rpx;
      font-weight: bold;
      color: #222;
    }

    &.status-pending .status-title {
      color: #ff9900;
    }

    &.status-paid .status-title {
      color: #19be6b;
    }

    &.status-cancelled .status-title,
    &.status-closed .status-title {
      color: #666;
    }

    .status-sub {
      font-size: 24rpx;
      color: #888;
      line-height: 36rpx;
    }
  }

  .section-card {
    background-color: #fff;
    margin: 20rpx;
    border-radius: 16rpx;
    padding: 26rpx;

    .section-title {
      font-size: 30rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 20rpx;
    }

    .address-row {
      display: flex;
      align-items: flex-start;
      gap: 16rpx;
      .address-body {
        flex: 1;
        .receiver {
          margin-bottom: 8rpx;
          .name {
            font-size: 30rpx;
            font-weight: bold;
            margin-right: 16rpx;
          }
          .phone {
            font-size: 26rpx;
            color: #666;
          }
        }
        .addr-text {
          font-size: 26rpx;
          color: #666;
          line-height: 1.5;
        }
      }
    }

    .goods-item {
      display: flex;
      margin-bottom: 20rpx;
      &:last-child {
        margin-bottom: 0;
      }
      .goods-img {
        width: 140rpx;
        height: 140rpx;
        object-fit: cover;
        border-radius: 10rpx;
        margin-right: 20rpx;
      }
      .goods-info {
        flex: 1;
        .goods-name {
          font-size: 28rpx;
          color: #333;
          margin-bottom: 8rpx;
        }
        .goods-spec {
          font-size: 24rpx;
          color: #999;
          margin-bottom: 12rpx;
        }
        .goods-price-row {
          display: flex;
          justify-content: space-between;
          .price {
            color: #ff4d4f;
            font-size: 28rpx;
            font-weight: bold;
          }
          .qty {
            font-size: 24rpx;
            color: #999;
          }
        }
      }
    }

    .meta-row {
      display: flex;
      justify-content: space-between;
      font-size: 26rpx;
      color: #666;
      padding: 12rpx 0;
      .amount {
        color: #ff4d4f;
        font-size: 32rpx;
        font-weight: bold;
      }
    }
  }

  .bottom-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    max-width: 750px;
    margin: 0 auto;
    background-color: #fff;
    padding: 20rpx 30rpx;
    display: flex;
    justify-content: flex-end;
    gap: 20rpx;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.06);
  }
}
</style>
