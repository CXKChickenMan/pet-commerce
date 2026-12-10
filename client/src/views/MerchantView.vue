<template>
  <div class="merchant-page">
    <PageHeader :title="pageTitle" />
    <div class="search-header">
      <SearchBar
        v-model="searchWord"
        placeholder="搜索商家或服务"
        bordered
        @search="handleSearch"
        @clear="handleSearch"
      />
    </div>

    <div class="merchant">
      <div class="custom-dropdown">
        <div class="dropdown-header">
          <div class="dropdown-item" :class="{ active: params.sortBy === 'distance' }" @click="changeSort(0)">
            <span class="dropdown-text">距离</span>
            <van-icon name="arrow-down" size="14" :color="params.sortBy === 'distance' ? '#ff9900' : '#999'" />
          </div>
          <div class="dropdown-item" :class="{ active: params.sortBy === 'rating' || params.sortBy === 'rating_asc' }" @click="changeSort(1)">
            <span class="dropdown-text">好评</span>
            <van-icon name="arrow-down" size="14" :color="params.sortBy === 'rating' || params.sortBy === 'rating_asc' ? '#ff9900' : '#999'" />
          </div>
          <div class="dropdown-item" @click="changeSort(2)">
            <span class="dropdown-text">价格</span>
            <van-icon name="arrow-down" size="14" color="#999" />
          </div>
        </div>
      </div>
    </div>

    <div class="tabs">
      <van-tabs
        v-model:active="currentIndex"
        color="#ffce2c"
        title-active-color="#ffce2c"
        @click-tab="handleSelect"
      >
        <van-tab v-for="item in list1" :key="item.name" :title="item.name" />
      </van-tabs>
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
        @click="goDetail(item)"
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
      description="当前条件下暂无商家"
    />

    <van-popup v-model:show="show" position="bottom" round>
      <van-picker
        :columns="columns"
        @cancel="close"
        @confirm="confirm"
      />
    </van-popup>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import SearchBar from '@/components/SearchBar.vue'
import { useRoute, useRouter } from 'vue-router'
import { get } from '@/utils/http'
import { formatDistance } from '@/utils/getcode'
import { toast } from '@/utils/feedback'
import { useLocationStore } from '@/store/location'
import type { MerchantItem } from '@/types'

interface MerchantListParams {
  keywords: string
  merchantName: string
  sortBy: 'rating' | 'rating_asc' | 'distance' | ''
}

const route = useRoute()
const router = useRouter()
const locationStore = useLocationStore()
const pageTitle = computed(() =>
  locationStore.currentCity ? `商家列表 · ${locationStore.currentCity}` : '商家列表'
)

const list1 = reactive([
  { name: '推荐' },
  { name: '寄养' },
  { name: '摄影' },
  { name: '美容' },
  { name: '洗澡' },
  { name: '接送' },
  { name: '疫苗' },
  { name: '训练' },
  { name: '玩具' },
  { name: '联盟' }
])

const currentIndex = ref<number>(0)
const searchWord = ref<string>('')

// 筛选参数（与后端 homeValidator.js 字段 keywords / merchantName / sortBy 对齐）
const params = reactive<MerchantListParams>({
  keywords: '',
  merchantName: '',
  sortBy: ''
})

const merchanList = ref<MerchantItem[]>([])
const currentPage = ref<number>(1)
const totalPages = ref<number>(0)
const listLoading = ref<boolean>(false)
const listFinished = ref<boolean>(false)
let merchantReqSeq = 0

const getMerchanList = async (page: number) => {
  const seq = ++merchantReqSeq
  listLoading.value = true
  try {
    const queryParams: Record<string, string | number> = { page, ...params }
    if (locationStore.currentCity) {
      queryParams.city = locationStore.currentCity
    }
    if (locationStore.lng !== null && locationStore.lat !== null) {
      queryParams.lng = locationStore.lng
      queryParams.lat = locationStore.lat
    }
    const data = await get<{
      list: MerchantItem[]
      pagination: { totalPages: number; current?: number; currentPage?: number }
    }>('/home/merchants', queryParams)
    if (seq !== merchantReqSeq) return
    if (page === 1) {
      merchanList.value = data.list || []
    } else {
      merchanList.value = [...merchanList.value, ...(data.list || [])]
    }
    totalPages.value = data.pagination.totalPages
    currentPage.value = data.pagination.current ?? data.pagination.currentPage ?? page
    listFinished.value = currentPage.value >= totalPages.value
  } catch (error) {
    if (seq !== merchantReqSeq) return
    console.error('获取失败', error)
    listFinished.value = true
  } finally {
    if (seq === merchantReqSeq) {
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

const handleSelect = ({ name, title }: { name: number; title: string }) => {
  searchWord.value = ''
  params.merchantName = ''
  if (name === 0) {
    params.keywords = ''
  } else {
    params.keywords = title
  }
  getMerchanList(1)
}

// 排序选择器
const show = ref<boolean>(false)
const columns = [
  { text: '默认', value: '' },
  { text: '由低到高', value: 'rating_asc' },
  { text: '由高到低', value: 'rating' }
]

const changeSort = (index: number) => {
  if (index === 0) {
    if (locationStore.lng === null || locationStore.lat === null) {
      toast('请先在首页定位或选择具体地址后再按距离排序')
      return
    }
    params.sortBy = params.sortBy === 'distance' ? '' : 'distance'
    getMerchanList(1)
    return
  }
  show.value = true
}

const close = () => {
  show.value = false
}

const confirm = ({ selectedOptions }: { selectedOptions: Array<{ text: string; value: string }> }) => {
  const chosen = selectedOptions[0]?.text
  if (chosen === '默认') {
    params.sortBy = ''
  } else if (chosen === '由高到低') {
    params.sortBy = 'rating'
  } else if (chosen === '由低到高') {
    params.sortBy = 'rating_asc'
  }
  getMerchanList(1)
  close()
}

const handleSearch = () => {
  params.merchantName = searchWord.value
  params.keywords = ''
  currentIndex.value = 0
  getMerchanList(1)
}

const goDetail = (item: MerchantItem) => {
  router.push({
    path: '/merchant-detail',
    query: { info: JSON.stringify(item) }
  })
}

onMounted(() => {
  const keyword = route.query.keyword ? String(route.query.keyword).trim() : ''
  const index = keyword
    ? list1.findIndex((item) => keyword.includes(item.name) || item.name.includes(keyword))
    : -1
  if (index > 0) {
    currentIndex.value = index
    params.keywords = list1[index].name
    params.merchantName = ''
  } else if (keyword && index === -1) {
    currentIndex.value = 0
    params.keywords = ''
    searchWord.value = keyword
    params.merchantName = keyword
  } else {
    currentIndex.value = 0
    params.keywords = ''
    params.merchantName = ''
  }
  getMerchanList(1)
})
</script>

<style lang="scss" scoped>
.merchant-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 24rpx;
  .search-header {
    background-color: #fff;
    padding: 16rpx 24rpx;
  }
  .merchant {
    width: 100%;
    .custom-dropdown {
      background-color: #fff;
      .dropdown-header {
        display: flex;
        align-items: center;
        border-bottom: 1rpx solid #f0f0f0;
      }
      .dropdown-item {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24rpx 20rpx;
        cursor: pointer;
        .dropdown-text {
          font-size: 28rpx;
          color: #333;
          margin-right: 10rpx;
        }
        &.active .dropdown-text {
          color: #ff9900;
          font-weight: 600;
        }
      }
    }
  }
  .tabs {
    background-color: #fff;
    padding: 0 10rpx;
  }
}

.service-card {
  display: flex;
  background-color: #fff;
  border-radius: 16rpx;
  margin: 10rpx 20rpx;
  padding: 20rpx;
  cursor: pointer;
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
</style>
