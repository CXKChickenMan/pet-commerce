<template>
  <div class="order-list-page">
    <PageHeader title="我的订单" />
    <van-tabs
      v-model:active="activeStatus"
      color="#ffce2c"
      title-active-color="#ffce2c"
      sticky
      @change="onTabChange"
    >
      <van-tab title="全部" name="ALL" />
      <van-tab title="待支付" name="PENDING" />
      <van-tab title="已支付" name="PAID" />
      <van-tab title="已取消" name="CANCELLED" />
      <van-tab title="已关闭" name="CLOSED" />
    </van-tabs>

    <van-list
      v-model:loading="loading"
      :finished="finished"
      :immediate-check="false"
      finished-text="没有更多订单了"
      @load="onLoadMore"
    >
      <div class="order-empty" v-if="!loading && orderList.length === 0">
        <van-empty description="暂无相关订单" />
      </div>

      <div
        class="order-card"
        v-for="order in orderList"
        :key="order.order_no"
        @click="goDetail(order.order_no)"
      >
        <div class="card-header">
          <span class="order-no">订单号：{{ order.order_no }}</span>
          <span class="order-status" :class="`status-${order.status.toLowerCase()}`">
            {{ statusLabelMap[order.status] || order.status }}
          </span>
        </div>

        <div class="card-items">
          <div class="item-row" v-for="item in order.items || []" :key="item.id || item.product_id">
            <img class="item-img" :src="item.product_image" :alt="item.product_name" />
            <div class="item-info">
              <div class="item-name">{{ item.product_name }}</div>
              <div class="item-spec">{{ item.spec || '默认规格' }}</div>
              <div class="item-price-row">
                <span class="item-price">￥{{ item.unit_price }}</span>
                <span class="item-qty">×{{ item.quantity }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <div class="total-amount">
            实付：<span class="price">￥{{ order.total_amount }}</span>
          </div>
          <div class="actions" @click.stop>
            <van-button
              v-if="order.status === 'PENDING'"
              size="small"
              plain
              @click="handleCancel(order.order_no)"
            >
              取消订单
            </van-button>
            <van-button
              size="small"
              color="#ffce2c"
              @click="goDetail(order.order_no)"
            >
              查看详情
            </van-button>
          </div>
        </div>
      </div>
    </van-list>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRoute, useRouter } from 'vue-router'
import { get, put } from '@/utils/http'
import { confirmDialog, toast } from '@/utils/feedback'
import type { OrderRecord, OrderStatus, Pagination } from '@/types'

const route = useRoute()
const router = useRouter()

const statusLabelMap: Record<OrderStatus, string> = {
  PENDING: '待支付',
  PAID: '已支付',
  CANCELLED: '已取消',
  CLOSED: '已关闭'
}

const activeStatus = ref<string>('ALL')
const orderList = ref<OrderRecord[]>([])
const currentPage = ref<number>(1)
const totalPages = ref<number>(0)
const loading = ref<boolean>(false)
const finished = ref<boolean>(false)
let ordersReqSeq = 0

const fetchOrders = async (page: number) => {
  const seq = ++ordersReqSeq
  loading.value = true
  try {
    const query: Record<string, any> = { page, pageSize: 10 }
    if (activeStatus.value !== 'ALL') {
      query.status = activeStatus.value
    }
    const data = await get<{ list: OrderRecord[]; pagination: Pagination }>('/order', query)
    if (seq !== ordersReqSeq) return
    if (page === 1) {
      orderList.value = data.list || []
    } else {
      orderList.value = [...orderList.value, ...(data.list || [])]
    }
    currentPage.value = data.pagination.currentPage
    totalPages.value = data.pagination.totalPages
    finished.value = currentPage.value >= totalPages.value
  } catch (error) {
    if (seq !== ordersReqSeq) return
    console.error('获取订单列表失败', error)
    finished.value = true
  } finally {
    if (seq === ordersReqSeq) {
      loading.value = false
    }
  }
}

const onTabChange = () => {
  currentPage.value = 1
  finished.value = false
  orderList.value = []
  fetchOrders(1)
}

const onLoadMore = () => {
  if (currentPage.value < totalPages.value) {
    fetchOrders(currentPage.value + 1)
  } else {
    finished.value = true
  }
}

const goDetail = (order_no: string) => {
  router.push({
    path: '/order-detail',
    query: { order_no }
  })
}

const handleCancel = async (order_no: string) => {
  const confirmed = await confirmDialog('提示', '确定要取消该订单吗？')
  if (!confirmed) return
  try {
    await put(`/order/${order_no}/cancel`)
    toast('订单已取消')
    fetchOrders(1)
  } catch (error) {
    console.error('取消订单失败', error)
  }
}

onMounted(() => {
  const qStatus = route.query.status ? String(route.query.status) : ''
  if (qStatus && ['PENDING', 'PAID', 'CANCELLED', 'CLOSED'].includes(qStatus)) {
    activeStatus.value = qStatus
  }
  fetchOrders(1)
})
</script>

<style lang="scss" scoped>
.order-list-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 30rpx;

  .order-card {
    background-color: #fff;
    margin: 20rpx;
    border-radius: 16rpx;
    padding: 24rpx;
    cursor: pointer;

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 18rpx;
      border-bottom: 1px solid #f5f5f5;

      .order-no {
        font-size: 24rpx;
        color: #666;
      }

      .order-status {
        font-size: 26rpx;
        font-weight: bold;
        &.status-pending {
          color: #ff9900;
        }
        &.status-paid {
          color: #19be6b;
        }
        &.status-cancelled,
        &.status-closed {
          color: #999;
        }
      }
    }

    .card-items {
      padding: 18rpx 0;

      .item-row {
        display: flex;
        margin-bottom: 16rpx;
        &:last-child {
          margin-bottom: 0;
        }

        .item-img {
          width: 130rpx;
          height: 130rpx;
          object-fit: cover;
          border-radius: 10rpx;
          margin-right: 20rpx;
          flex-shrink: 0;
        }

        .item-info {
          flex: 1;
          .item-name {
            font-size: 28rpx;
            color: #333;
            margin-bottom: 8rpx;
          }
          .item-spec {
            font-size: 24rpx;
            color: #999;
            margin-bottom: 12rpx;
          }
          .item-price-row {
            display: flex;
            justify-content: space-between;
            .item-price {
              font-size: 28rpx;
              color: #333;
              font-weight: bold;
            }
            .item-qty {
              font-size: 24rpx;
              color: #999;
            }
          }
        }
      }
    }

    .card-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 18rpx;
      border-top: 1px solid #f5f5f5;

      .total-amount {
        font-size: 26rpx;
        color: #333;
        .price {
          color: #ff4d4f;
          font-size: 32rpx;
          font-weight: bold;
        }
      }

      .actions {
        display: flex;
        gap: 14rpx;
      }
    }
  }
}
</style>
