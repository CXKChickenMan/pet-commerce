<template>
  <div class="product-detail">
    <PageHeader title="商品详情" />
    <van-swipe class="swiper" :autoplay="3000" indicator-color="#fff">
      <van-swipe-item v-for="item in productImages" :key="item.id">
        <img :src="item.img_url" alt="商品轮播图" />
      </van-swipe-item>
    </van-swipe>

    <!-- 商品信息 -->
    <div class="product-info">
      <div class="price-box">
        <span class="price">￥{{ productInfo.price }}</span>
        <span class="original-price">￥{{ productInfo.o_price }}</span>
      </div>
      <div class="title">{{ productInfo.name }}</div>
      <div class="desc">{{ productInfo.desc }}</div>
    </div>

    <!-- 规格选择 -->
    <div class="spec-section" @click="openSpecPopup('both')">
      <span class="label">规格</span>
      <div class="selected-spec">
        <span>{{ selectedSpec || '请选择规格' }}</span>
        <van-icon name="arrow" size="16" color="#999" />
      </div>
    </div>

    <!-- 商品详情 -->
    <div class="detail-section">
      <div class="section-title">商品详情</div>
      <div class="detail-content">
        <img
          v-for="item in productImages"
          :key="item.id"
          class="detail-image"
          :src="item.img_url"
          alt="商品详情图"
        />
      </div>
    </div>

    <!-- 底部操作区域 -->
    <div class="bottom-bar">
      <div class="left-btns">
        <div class="icon-btn" @click="goHome">
          <van-icon name="wap-home-o" size="22" color="#666" />
          <span>首页</span>
        </div>
        <div class="icon-btn" @click="goCart">
          <van-icon name="shopping-cart-o" size="22" color="#666" />
          <span>购物车</span>
        </div>
      </div>
      <div class="right-btns">
        <div class="cart-btn" @click="addCart">加入购物车</div>
        <div class="buy-btn" @click="buyNow">立即购买</div>
      </div>
    </div>

    <ProductSpecPopup
      :show="show"
      :product="productInfo"
      :mode="popupMode"
      @close="handleClose"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { get } from '@/utils/http'
import { getStorage } from '@/utils/storage'
import { useSpecStore } from '@/store/spec'
import type { ProductDetailImage, ProductItem } from '@/types'
import PageHeader from '@/components/PageHeader.vue'
import ProductSpecPopup from '@/components/ProductSpecPopup.vue'

const route = useRoute()
const router = useRouter()
const specStore = useSpecStore()

const productInfo = ref<ProductItem>({} as ProductItem)
const productImages = ref<ProductDetailImage[]>([])

const getImages = async () => {
  if (!productInfo.value.id) return
  try {
    const res = await get<ProductDetailImage[]>('/select/detail', { product_id: productInfo.value.id })
    productImages.value = res || []
  } catch (error) {
    console.error('失败', error)
  }
}

onMounted(() => {
  const rawProduct = route.query.product ? String(route.query.product) : ''
  if (rawProduct) {
    try {
      productInfo.value = JSON.parse(rawProduct) as ProductItem
      getImages()
    } catch (error) {
      console.error('解析商品参数失败', error)
    }
  }
  specStore.setSpec('')
  specStore.setSpecIds([])
  specStore.setCount(1)
  specStore.setTotal(0)
})

// 规格弹窗（按触发入口区分按钮模式：规格栏 both / 加入购物车 cart / 立即购买 buy）
const show = ref<boolean>(false)
const popupMode = ref<'both' | 'cart' | 'buy'>('both')
const openSpecPopup = (mode: 'both' | 'cart' | 'buy') => {
  popupMode.value = mode
  show.value = true
}
const handleClose = () => {
  show.value = false
}

// 从 Pinia 中取出已选规格文案用于页面展示
const selectedSpec = computed(() => specStore.specText)

const addCart = () => {
  openSpecPopup('cart')
}

const buyNow = () => {
  openSpecPopup('buy')
}

const goHome = () => {
  router.push('/index')
}

const goCart = () => {
  const accessToken = getStorage<string>('accessToken', '')
  if (!accessToken) {
    router.push('/login')
    return
  }
  router.push('/cart')
}
</script>

<style lang="scss" scoped>
.product-detail {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 140rpx;
  .swiper {
    width: 100%;
    height: 750rpx;
    img {
      width: 100%;
      height: 750rpx;
      object-fit: cover;
      display: block;
    }
  }
  .product-info {
    background-color: #fff;
    padding: 30rpx;
    margin-bottom: 20rpx;
    .price-box {
      margin-bottom: 20rpx;
      .price {
        color: #ff6b81;
        font-size: 40rpx;
        font-weight: bold;
        margin-right: 20rpx;
      }
      .original-price {
        color: #999;
        font-size: 28rpx;
        text-decoration: line-through;
      }
    }
    .title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 16rpx;
    }
    .desc {
      font-size: 28rpx;
      color: #666;
      line-height: 1.6;
    }
  }
  .spec-section {
    display: flex;
    align-items: center;
    background-color: #fff;
    padding: 30rpx;
    margin-bottom: 20rpx;
    justify-content: space-between;
    cursor: pointer;
    .label {
      font-size: 28rpx;
      color: #333;
    }
    .selected-spec {
      display: flex;
      align-items: center;
      color: #666;
      font-size: 28rpx;
      span {
        margin-right: 10rpx;
      }
    }
  }
  .detail-section {
    background-color: #fff;
    padding: 30rpx;
    .section-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #333;
      margin-bottom: 30rpx;
    }
    .detail-content {
      padding: 20rpx;
      .detail-image {
        width: 100%;
        height: auto;
        display: block;
        margin-bottom: 20rpx;
        border-radius: 12rpx;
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
    height: 110rpx;
    background-color: #fff;
    display: flex;
    align-items: center;
    padding: 0 30rpx;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
    .left-btns {
      display: flex;
      margin-right: 30rpx;
      .icon-btn {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-right: 30rpx;
        cursor: pointer;
        span {
          font-size: 24rpx;
          color: #666;
          margin-top: 4rpx;
        }
      }
    }
    .right-btns {
      display: flex;
      flex: 1;
      .cart-btn,
      .buy-btn {
        flex: 1;
        height: 80rpx;
        border-radius: 40rpx;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 32rpx;
        font-weight: bold;
        cursor: pointer;
      }
      .cart-btn {
        background-color: #fff8e6;
        color: #ffce2c;
        margin-right: 20rpx;
      }
      .buy-btn {
        background-color: #ffce2c;
        color: #fff;
      }
    }
  }
}
</style>
