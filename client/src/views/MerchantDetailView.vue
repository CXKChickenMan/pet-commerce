<template>
  <div class="merchant-detail">
    <PageHeader title="商家详情" />
    <!-- 商家基础信息 -->
    <div class="merchant-info">
      <img class="merchant-bg" src="/static/modules/service/cat.jpg" alt="商家背景" />
      <div class="merchant-card">
        <div class="merchant-header">
          <img class="merchant-avatar" :src="merchant_info.pic" :alt="merchant_info.merchant_name" />
          <div class="merchant-basic">
            <span class="merchant-name">{{ merchant_info.merchant_name }}</span>
            <div class="rating-info">
              <van-rate
                :model-value="Number(merchant_info.rating)"
                readonly
                allow-half
                color="#ffce2c"
                void-color="#b2b2b2"
                :size="14"
              />
              <span class="rating-text">{{ merchant_info.rating }}</span>
              <span class="review-count" v-if="Number(merchant_info.rating) > 4.5">（ 精选商家 ）</span>
            </div>
            <div class="distance-info">
              <span class="distance-text">
                {{ merchant_info.address }}
              </span>
            </div>
          </div>
        </div>
        <div class="merchant-tags" v-if="merchant_info.tag">
          <div class="tag-item" v-for="(item, index) in merchant_info.tag.split(',')" :key="index">
            {{ item }}
          </div>
        </div>
      </div>
    </div>

    <!-- 商家服务 -->
    <div class="service-section">
      <div class="section-title">
        <span class="title-text">服务项目</span>
      </div>
      <div class="service-list">
        <div class="service-item" v-for="item in serviceList" :key="item.id">
          <img class="service-icon" src="/static/modules/service/pet1.png" alt="服务图标" />
          <div class="service-info">
            <span class="service-name">{{ item.service_name }}</span>
            <div class="service-price">
              <span class="price-symbol">￥</span>
              <span class="price-value">{{ item.service_price }}</span>
              <span class="price-unit">/{{ item.service_unit }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 商家信息 -->
    <div class="info-section">
      <div class="section-title">
        <span class="title-text">商家信息</span>
      </div>
      <div class="info-list">
        <div class="info-item">
          <van-icon name="location-o" size="18" color="#666" />
          <span class="info-label">地址：</span>
          <span class="info-value">{{ merchant_info.address }}</span>
        </div>
        <div class="info-item">
          <van-icon name="clock-o" size="18" color="#666" />
          <span class="info-label">营业时间：</span>
          <span class="info-value">{{ merchant_info.bussiness_hours || merchant_info.business_hours || '暂无' }}</span>
        </div>
        <div class="info-item">
          <van-icon name="phone-o" size="18" color="#666" />
          <span class="info-label">联系电话：</span>
          <span class="info-value" style="color: #ffce2c;">{{ merchant_info.phone }}</span>
        </div>
      </div>
    </div>

    <div class="bottom-bar">
      <div class="primary-actions">
        <van-button
          type="primary"
          color="#ffce2c"
          class="action-btn-right"
          @click="call"
        >
          拨打电话
        </van-button>
        <van-button
          plain
          color="#ffce2c"
          class="action-btn-right"
          @click="viewLocation"
        >
          查看位置
        </van-button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRoute } from 'vue-router'
import { get } from '@/utils/http'
import { toast } from '@/utils/feedback'
import type { MerchantItem, MerchantServiceItem } from '@/types'

const route = useRoute()

const merchant_info = ref<MerchantItem>({} as MerchantItem)
const serviceList = ref<MerchantServiceItem[]>([])

const getService = async () => {
  if (!merchant_info.value.merchant_id) return
  try {
    const data = await get<MerchantServiceItem[]>('/service/merchantService', {
      merchant_id: merchant_info.value.merchant_id
    })
    serviceList.value = data || []
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  const rawInfo = route.query.info ? String(route.query.info) : ''
  if (rawInfo) {
    try {
      merchant_info.value = JSON.parse(rawInfo) as MerchantItem
      getService()
    } catch (error) {
      console.error('解析商家参数失败', error)
    }
  }
})

// 拨打电话（H5 端使用 tel: 协议）
const call = () => {
  if (merchant_info.value.phone) {
    window.location.href = `tel:${merchant_info.value.phone}`
  }
}

// 查看位置（H5 端跳转高德网页地图）
const viewLocation = () => {
  const rawLng = merchant_info.value.lng
  const rawLat = merchant_info.value.lat
  const lng = rawLng !== null && rawLng !== undefined ? Number(rawLng) : NaN
  const lat = rawLat !== null && rawLat !== undefined ? Number(rawLat) : NaN
  const name = encodeURIComponent(merchant_info.value.merchant_name || '商家位置')

  if (Number.isFinite(lng) && Number.isFinite(lat)) {
    window.open(
      `https://uri.amap.com/marker?position=${lng},${lat}&name=${name}&coordinate=gaode&callnative=0`,
      '_blank'
    )
    return
  }

  if (merchant_info.value.address) {
    const keyword = encodeURIComponent(merchant_info.value.address)
    window.open(`https://uri.amap.com/search?keyword=${keyword}&callnative=0`, '_blank')
    return
  }

  toast('暂无商家位置信息')
}
</script>

<style lang="scss" scoped>
.merchant-detail {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 140rpx;
  .merchant-info {
    position: relative;
    .merchant-bg {
      width: 100%;
      height: 300rpx;
      object-fit: cover;
      display: block;
    }
    .merchant-card {
      position: absolute;
      bottom: -60rpx;
      left: 30rpx;
      right: 30rpx;
      background-color: #fff;
      border-radius: 16rpx;
      padding: 30rpx;
      box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.1);
      .merchant-header {
        display: flex;
        align-items: center;
        margin-bottom: 20rpx;
        .merchant-avatar {
          width: 120rpx;
          height: 120rpx;
          object-fit: cover;
          border-radius: 12rpx;
          margin-right: 20rpx;
        }
        .merchant-basic {
          flex: 1;
          .merchant-name {
            font-size: 36rpx;
            font-weight: bold;
            color: #000;
            line-height: 50rpx;
            margin-bottom: 12rpx;
            display: block;
          }
          .rating-info {
            display: flex;
            align-items: center;
            margin-bottom: 8rpx;
            .rating-text {
              color: #ffce2c;
              font-size: 28rpx;
              margin-left: 10rpx;
            }
            .review-count {
              color: #999;
              font-size: 24rpx;
              margin-left: 10rpx;
            }
          }
          .distance-info {
            .distance-text {
              color: #666;
              font-size: 24rpx;
            }
          }
        }
      }
      .merchant-tags {
        display: flex;
        flex-wrap: wrap;
        .tag-item {
          padding: 6rpx 16rpx;
          font-size: 20rpx;
          border-radius: 20rpx;
          margin-right: 12rpx;
          margin-bottom: 8rpx;
          background-color: rgba(255, 206, 44, 0.1);
          color: #ffce2c;
          border: 1px solid rgba(255, 206, 44, 0.3);
        }
      }
    }
  }
  .service-section {
    background-color: #fff;
    margin: 0 30rpx;
    margin-top: 80rpx;
    border-radius: 16rpx;
    padding: 30rpx;
    .section-title {
      margin-bottom: 30rpx;
      .title-text {
        font-size: 32rpx;
        font-weight: bold;
        color: #000;
      }
    }
    .service-list {
      .service-item {
        display: flex;
        align-items: center;
        padding: 20rpx 0;
        border-bottom: 1px solid #f0f0f0;
        .service-icon {
          width: 80rpx;
          height: 80rpx;
          object-fit: cover;
          margin-right: 20rpx;
        }
        .service-info {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16rpx;
          .service-name {
            font-size: 28rpx;
            font-weight: bold;
            color: #222;
          }
          .service-price {
            flex-shrink: 0;
            .price-symbol {
              color: #ff9900;
              font-size: 24rpx;
            }
            .price-value {
              color: #ff9900;
              font-size: 32rpx;
              font-weight: bold;
              margin: 0 2rpx;
            }
            .price-unit {
              color: #999;
              font-size: 24rpx;
            }
          }
        }
      }
    }
  }
  .info-section {
    background-color: #fff;
    margin: 0 30rpx;
    margin-top: 20rpx;
    border-radius: 16rpx;
    padding: 30rpx;
    .section-title {
      margin-bottom: 30rpx;
      .title-text {
        font-size: 32rpx;
        font-weight: bold;
        color: #000;
      }
    }
    .info-list {
      .info-item {
        display: flex;
        align-items: center;
        padding: 20rpx 0;
        border-bottom: 1px solid #f0f0f0;
        .info-label {
          font-size: 28rpx;
          color: #666;
          margin-left: 16rpx;
          margin-right: 8rpx;
        }
        .info-value {
          flex: 1;
          font-size: 28rpx;
          color: #333;
        }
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
    border-top: 1px solid #f0f0f0;
    padding: 20rpx 30rpx;
    .primary-actions {
      display: flex;
      justify-content: flex-end;
      gap: 20rpx;
      .action-btn-right {
        min-width: 180rpx;
      }
    }
  }
}
</style>
