<template>
  <div class="container">
    <div class="header">
      <div class="nav-content">
        <div class="location" @click="showCityPicker = true">
          <van-icon name="location-o" size="18" color="#222" />
          <span class="city">{{ cityLabel }}</span>
          <van-icon name="arrow-down" size="12" color="#222" />
        </div>
        <div class="search-box">
          <SearchBar
            v-model="searchKeyword"
            placeholder="搜索宠物服务"
            @search="handleHomeSearch"
          />
        </div>
      </div>
    </div>

    <div class="content">
      <van-swipe class="banner-swiper" :autoplay="3000" indicator-color="#fff">
        <van-swipe-item v-for="(item, idx) in bannerList" :key="item.url || idx">
          <div class="swiper-item-content">
            <img :src="item.url" alt="轮播图" />
          </div>
        </van-swipe-item>
      </van-swipe>

      <div class="part part-nav">
        <div ref="navScrollRef" class="scroll-list" @scroll="updateNavScrollState">
          <div
            class="scroll-item"
            v-for="item in partList"
            :key="item.title"
            @click="goMerchant(item.title)"
          >
            <img class="scroll-image" :src="item.url" :alt="item.title" />
            <span class="item-title">{{ item.title }}</span>
          </div>
        </div>
        <div v-if="navScrollable" class="scroll-indicator">
          <div
            class="scroll-thumb"
            :style="{ transform: `translateX(${(navProgress * 128.57).toFixed(2)}%)` }"
          ></div>
        </div>
      </div>

      <van-list
        v-model:loading="listLoading"
        :finished="listFinished"
        :immediate-check="false"
        finished-text="我是有底线的"
        @load="onLoadMore"
      >
        <div
          class="service-card"
          v-for="item in merchanList"
          :key="item.merchant_id"
          @click="goMerchantDetail(item)"
        >
          <img class="service-img" :src="item.pic" :alt="item.merchant_name" />
          <div class="service-info">
            <span class="service-name">{{ item.merchant_name }}</span>
            <div class="rate-area">
              <van-rate
                :model-value="Number(item.rating)"
                readonly
                allow-half
                void-color="#b2b2b2"
                color="#ffce2c"
                :size="14"
              />
              <span class="rate-text">{{ item.rating }}</span>
            </div>
            <div class="service-detail-row">
              <span class="service-detail">{{ item.address }}</span>
              <span v-if="item.distance !== null && item.distance !== undefined" class="service-distance">
                {{ formatDistance(item.distance) }}
              </span>
            </div>
            <div class="tag-area" v-if="item.service">
              <div class="tag-item" v-for="tag in item.service.split(',')" :key="tag">{{ tag }}</div>
            </div>
            <div class="price-area">
              <div class="hui-badge">惠</div>【新客福利】<span class="price-highlight">￥19.9</span>代金券可领
            </div>
          </div>
        </div>
      </van-list>

      <van-empty
        v-if="!listLoading && merchanList.length === 0"
        description="当前城市暂无合作商家"
      />
    </div>

    <CitySelectPopup
      v-model:show="showCityPicker"
      :locating="locating"
      @select="handleCityOrAddressSelect"
      @relocate="handleRelocate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import CitySelectPopup, { type CitySelectPayload } from '@/components/CitySelectPopup.vue'
import SearchBar from '@/components/SearchBar.vue'
import { formatDistance, reverseCode } from '@/utils/getcode'
import { get } from '@/utils/http'
import { confirmDialog, toast } from '@/utils/feedback'
import { useLocationStore } from '@/store/location'
import type { MerchantItem, PartItem } from '@/types'

const router = useRouter()
const locationStore = useLocationStore()
const searchKeyword = ref<string>('')
const showCityPicker = ref<boolean>(false)
const locating = ref<boolean>(false)

const cityLabel = computed(() => {
  if (locating.value) {
    return '定位中'
  }
  return locationStore.addressName || locationStore.currentCity || '全部城市'
})

// 地理信息定位（浏览器原生 geolocation）
const startLocation = (manual = false) => {
  if (!navigator.geolocation) {
    if (manual) {
      toast('当前浏览器不支持定位，请手动选择城市')
    }
    getMerchanList(1)
    return
  }
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { longitude, latitude } = pos.coords
      try {
        const res = await reverseCode(longitude, latitude)
        const resolvedLng = typeof res.lng === 'number' ? res.lng : longitude
        const resolvedLat = typeof res.lat === 'number' ? res.lat : latitude
        if (res.city) {
          locationStore.setLocatedCity(res.city)
          locationStore.setCity(res.city, { lng: resolvedLng, lat: resolvedLat })
        }
        const applied = await getMerchanList(1)
        if (applied && merchanList.value.length === 0 && locationStore.currentCity) {
          toast(`${locationStore.currentCity}暂未开通服务，已展示全部商家`)
          locationStore.setCity('', { lng: resolvedLng, lat: resolvedLat })
          await getMerchanList(1)
        }
      } catch {
        if (manual) {
          toast('定位城市失败，已为您展示全部商家')
        }
        await getMerchanList(1)
      } finally {
        locating.value = false
      }
    },
    async () => {
      locating.value = false
      if (manual) {
        const confirmed = await confirmDialog('提示', '需要获取您的位置信息，请在浏览器设置中允许定位权限并重试')
        if (confirmed) {
          toast('请在浏览器地址栏左侧开启定位权限后重试')
        }
      }
      await getMerchanList(1)
    },
    { enableHighAccuracy: false, timeout: 5000, maximumAge: 60000 }
  )
}

const handleCityOrAddressSelect = async (payload: CitySelectPayload) => {
  locationStore.setCity(payload.city, {
    lng: payload.lng,
    lat: payload.lat,
    addressName: payload.addressName
  })
  merchanList.value = []
  listFinished.value = false
  const applied = await getMerchanList(1)

  if (applied && merchanList.value.length === 0 && locationStore.currentCity) {
    toast(`${locationStore.currentCity}暂未开通服务，已为您展示全部商家`)
    locationStore.setCity('')
    await getMerchanList(1)
  }
}

const handleRelocate = () => {
  startLocation(true)
}

const handleHomeSearch = () => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    router.push('/merchant')
    return
  }
  router.push({
    path: '/merchant',
    query: { keyword }
  })
}

// banner获取
const bannerList = ref<Array<{ url: string; title?: string }>>([])
const getBannerList = async () => {
  try {
    const data = await get<{ banner: Array<{ url: string; title?: string }> }>('/home/banner')
    bannerList.value = data.banner || []
  } catch (err) {
    console.error(err)
  }
}

// 功能列表板块
const partList = ref<PartItem[]>([])
const navScrollRef = ref<HTMLElement | null>(null)
const navProgress = ref<number>(0)
const navScrollable = ref<boolean>(true)

const updateNavScrollState = () => {
  const el = navScrollRef.value
  if (!el) return
  const maxScroll = el.scrollWidth - el.clientWidth
  if (maxScroll <= 2) {
    navScrollable.value = false
    navProgress.value = 0
    return
  }
  navScrollable.value = true
  navProgress.value = Math.min(1, Math.max(0, el.scrollLeft / maxScroll))
}

const getPartList = async () => {
  try {
    const data = await get<{ part: PartItem[] }>('/home/part')
    partList.value = data.part || []
    await nextTick()
    updateNavScrollState()
  } catch (err) {
    console.error(err)
  }
}

// 商家列表与分页加载
const merchanList = ref<MerchantItem[]>([])
const currentPage = ref<number>(1)
const totalPages = ref<number>(0)
const listLoading = ref<boolean>(false)
const listFinished = ref<boolean>(false)
let merchantRequestSeq = 0

const getMerchanList = async (page: number): Promise<boolean> => {
  const requestSeq = ++merchantRequestSeq
  listLoading.value = true
  try {
    const queryParams: Record<string, string | number> = { page }
    if (locationStore.currentCity) {
      queryParams.city = locationStore.currentCity
    }
    if (locationStore.lng !== null && locationStore.lat !== null) {
      queryParams.lng = locationStore.lng
      queryParams.lat = locationStore.lat
      queryParams.sortBy = 'distance'
    }
    const data = await get<{
      list: MerchantItem[]
      pagination: { totalPages: number; current?: number; currentPage?: number }
    }>('/home/merchants', queryParams)
    if (requestSeq !== merchantRequestSeq) {
      return false
    }
    if (page === 1) {
      merchanList.value = data.list || []
    } else {
      merchanList.value = [...merchanList.value, ...(data.list || [])]
    }
    totalPages.value = data.pagination.totalPages
    currentPage.value = data.pagination.current ?? data.pagination.currentPage ?? page
    listFinished.value = currentPage.value >= totalPages.value
    return true
  } catch (error) {
    if (requestSeq !== merchantRequestSeq) {
      return false
    }
    console.error('获取失败', error)
    listFinished.value = true
    return false
  } finally {
    if (requestSeq === merchantRequestSeq) {
      listLoading.value = false
    }
  }
}

const onLoadMore = () => {
  if (currentPage.value < totalPages.value) {
    getMerchanList(currentPage.value + 1)
  } else {
    listFinished.value = true
  }
}

const goMerchant = (title: string) => {
  router.push({
    path: '/merchant',
    query: { keyword: title }
  })
}

const goMerchantDetail = (item: MerchantItem) => {
  router.push({
    path: '/merchant-detail',
    query: { info: JSON.stringify(item) }
  })
}

onMounted(() => {
  getBannerList()
  getPartList()
  locationStore.fetchOpenCities()
  if (locationStore.currentCity) {
    getMerchanList(1)
  } else {
    startLocation(false)
  }
})
</script>

<style lang="scss" scoped>
.container {
  box-sizing: border-box;
  background-color: #f7f7f7;
  min-height: calc(100vh - 50px);
  .header {
    background-color: $uni-color-primary;
    height: 112rpx;
    position: sticky;
    top: 0;
    z-index: 99;
    display: flex;
    align-items: center;

    .nav-content {
      display: flex;
      align-items: center;
      padding: 0 24rpx;
      width: 100%;
      box-sizing: border-box;

      .location {
        display: flex;
        align-items: center;
        margin-right: 16rpx;
        cursor: pointer;

        .city {
          color: #222;
          font-weight: 600;
          font-size: 28rpx;
          margin: 0 6rpx;
          max-width: 150rpx;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .search-box {
        flex: 1;
        min-width: 0;
      }
    }
  }
  .content {
    padding: 0 20rpx 24rpx;
    .banner-swiper {
      width: 100%;
      height: 350rpx;
      margin-top: 20rpx;
      border-radius: 16rpx;
      overflow: hidden;

      .swiper-item-content {
        width: 100%;
        height: 350rpx;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 16rpx;
          display: block;
        }
      }
    }

    .part {
      background-color: #fff;
      margin-top: 20rpx;
      margin-bottom: 24rpx;
      border-radius: 16rpx;
      padding: 30rpx;

      &.part-nav {
        padding: 22rpx 16rpx 16rpx;
      }

      .scroll-list {
        display: flex;
        overflow-x: auto;
        scroll-snap-type: x mandatory;
        -webkit-overflow-scrolling: touch;
        &::-webkit-scrollbar {
          display: none;
        }
      }

      .scroll-item {
        flex: 0 0 20%;
        box-sizing: border-box;
        scroll-snap-align: start;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        cursor: pointer;

        .scroll-image {
          width: 72rpx;
          height: 72rpx;
          box-sizing: border-box;
          margin: 0 auto;
          object-fit: cover;
          display: block;
        }

        .item-title {
          font-size: 22rpx;
          color: $uni-text-color;
          white-space: nowrap;
          display: block;
          margin-top: 8rpx;
        }
      }

      .scroll-indicator {
        width: 64rpx;
        height: 6rpx;
        margin: 14rpx auto 0;
        border-radius: 999px;
        background-color: #ececec;
        overflow: hidden;

        .scroll-thumb {
          width: 28rpx;
          height: 100%;
          border-radius: 999px;
          background-color: $uni-color-primary;
        }
      }
    }
    .service-card {
      display: flex;
      background-color: #fff;
      border-radius: 16rpx;
      margin: 10rpx 0;
      padding: 20rpx;
      .service-img {
        width: 160rpx;
        height: 160rpx;
        object-fit: cover;
        background-color: #ddd;
        border-radius: 8rpx;
        margin-right: 20rpx;
        margin-top: 8rpx;
        flex-shrink: 0;
      }
      .service-info {
        flex: 1;
        min-width: 0;
        .service-name {
          font-size: 32rpx;
          font-weight: bold;
          color: #000;
          line-height: 44rpx;
          display: block;
          margin-bottom: 8rpx;
        }
        .rate-area {
          display: flex;
          align-items: center;
          margin-bottom: 8rpx;
          .rate-text {
            color: $uni-color-primary;
            font-size: 28rpx;
            margin-left: 10rpx;
          }
        }
        .service-detail-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12rpx;
          margin-bottom: 20rpx;

          .service-detail {
            font-size: 24rpx;
            color: #999;
            line-height: 34rpx;
            flex: 1;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .service-distance {
            font-size: 22rpx;
            color: #666;
            flex-shrink: 0;
          }
        }
        .tag-area {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          margin: 12rpx 0;
          gap: 10rpx;
          .tag-item {
            font-size: 18rpx;
            padding: 4rpx 14rpx;
            border-radius: 20rpx;
            border: 1px solid;
            &:nth-child(1) {
              color: #ff6b81;
              border-color: #ff6b81;
              background-color: rgba(255, 107, 129, 0.1);
            }
            &:nth-child(2) {
              color: #ffce2c;
              border-color: #ffce2c;
              background-color: rgba(255, 206, 44, 0.1);
            }
            &:nth-child(3) {
              color: #19be6b;
              border-color: #19be6b;
              background-color: rgba(25, 190, 107, 0.1);
            }
            &:nth-child(4) {
              color: #ff9900;
              border-color: #ff9900;
              background-color: rgba(255, 153, 0, 0.1);
            }
          }
        }
        .price-area {
          display: flex;
          align-items: center;
          margin-top: 16rpx;
          font-size: 24rpx;
          color: #666;
          .hui-badge {
            background-color: $uni-color-primary;
            color: #fff;
            font-size: 20rpx;
            padding: 2rpx 8rpx;
            border-radius: 4rpx;
            margin-right: 8rpx;
          }
          .price-highlight {
            color: #ff6b81;
            font-size: 24rpx;
            margin: 0 4rpx;
          }
        }
      }
    }
  }
}
</style>
