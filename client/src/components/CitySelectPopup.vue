<template>
  <div class="city-popup-wrapper">
    <!-- 底部弹窗：通过 :show + @update:show 透传父组件的 v-model:show，@open 时懒加载已开通城市 -->
    <van-popup
      :show="show"
      position="bottom"
      round
      :style="{ height: '85vh' }"
      @update:show="emit('update:show', $event)"
      @open="handleOpen"
    >
      <div class="city-popup">
        <!-- 弹窗标题栏 -->
        <div class="popup-header">
          <span class="popup-title">选择城市或位置</span>
          <van-icon name="cross" size="20" color="#666" @click="close" />
        </div>

        <!-- 关键词搜索框：同时支持本地城市匹配与远程地址联想 -->
        <van-search
          v-model="searchText"
          shape="round"
          placeholder="输入城市名、拼音或具体地址（如云龙万达）"
          autocomplete="off"
          clearable
        />

        <div class="popup-body">
          <!-- 搜索态：有输入关键词时，展示“匹配城市 + 相关地点联想” -->
          <template v-if="trimmedSearch">
            <!-- 本地匹配到的城市列表 -->
            <div v-if="matchedCities.length > 0" class="section-block">
              <div class="section-label">匹配城市</div>
              <div class="tag-grid">
                <div
                  v-for="city in matchedCities"
                  :key="city.name"
                  class="city-pill"
                  :class="{ active: isCityActive(city.name) }"
                  @click="chooseCity(city.name)"
                >
                  {{ city.name }}
                </div>
              </div>
            </div>

            <!-- 远程接口返回的具名地点联想列表（含经纬度） -->
            <div class="section-block">
              <div class="section-label">相关地点</div>
              <van-loading v-if="tipLoading" size="20" class="tip-loading">搜索地址中...</van-loading>
              <div v-else-if="addressTips.length > 0" class="tip-list">
                <div
                  v-for="tip in addressTips"
                  :key="tip.id"
                  class="tip-item"
                  @click="chooseAddressTip(tip)"
                >
                  <van-icon name="location-o" size="16" color="#ff9900" class="tip-icon" />
                  <div class="tip-info">
                    <div class="tip-name">{{ tip.name }}</div>
                    <div class="tip-addr">{{ tip.district }} {{ tip.address }}</div>
                  </div>
                  <span v-if="tip.city" class="tip-city">{{ tip.city }}</span>
                </div>
              </div>
              <van-empty
                v-else-if="matchedCities.length === 0"
                image-size="64"
                description="未找到匹配的城市或地点"
              />
            </div>
          </template>

          <!-- 默认态：未输入关键词时，展示“当前位置 + 已开通城市 + 全国 A-Z 索引” -->
          <template v-else>
            <!-- 当前定位展示与重新定位入口 -->
            <div class="section-block">
              <div class="locate-row">
                <div class="locate-current">
                  <span class="section-label inline">当前位置：</span>
                  <span class="locate-value">
                    {{ locationStore.addressName || locationStore.locatedCity || locationStore.currentCity || '全部城市' }}
                  </span>
                </div>
                <span class="relocate-btn" @click="handleRelocate">
                  <van-icon name="aim" size="14" />
                  {{ locating ? '定位中...' : '重新定位' }}
                </span>
              </div>
            </div>

            <!-- 后端返回的已开通服务城市（带商家数量） -->
            <div class="section-block">
              <div class="section-label">已开通服务城市</div>
              <div class="tag-grid">
                <div
                  class="city-pill"
                  :class="{ active: !locationStore.currentCity }"
                  @click="chooseCity('')"
                >
                  全部城市
                </div>
                <div
                  v-for="item in locationStore.openCities"
                  :key="item.city"
                  class="city-pill"
                  :class="{ active: isCityActive(item.city) }"
                  @click="chooseCity(item.city)"
                >
                  {{ item.city }} ({{ item.count }})
                </div>
              </div>
            </div>

            <!-- 全国城市按首字母 A-Z 索引列表 -->
            <div class="section-block index-section">
              <div class="section-label">全国城市</div>
              <van-index-bar :index-list="indexLetters" :sticky="false">
                <template v-for="group in CITY_GROUPS" :key="group.letter">
                  <van-index-anchor :index="group.letter" />
                  <van-cell
                    v-for="city in group.cities"
                    :key="city.name"
                    :title="city.name"
                    clickable
                    @click="chooseCity(city.name)"
                  />
                </template>
              </van-index-bar>
            </div>
          </template>
        </div>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { CITY_GROUPS } from '@/constants/cities'
import { useLocationStore } from '@/store/location'
import { searchAddressTips, type AddressTip } from '@/utils/getcode'

// 选中城市或具体地址后回传给父组件的数据结构
export interface CitySelectPayload {
  city: string
  lng?: number | null
  lat?: number | null
  addressName?: string
}

// 接收父组件传入的弹窗显隐状态与定位中状态
const props = defineProps<{
  show: boolean
  locating: boolean
}>()

// 向父组件派发事件：同步弹窗显隐、回传选中结果、触发重新定位
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void
  (e: 'select', payload: CitySelectPayload): void
  (e: 'relocate'): void
}>()

const locationStore = useLocationStore()
// 搜索框绑定值、远程地址联想结果、联想请求加载状态
const searchText = ref<string>('')
const addressTips = ref<AddressTip[]>([])
const tipLoading = ref<boolean>(false)
// 防抖定时器句柄 & 请求递增序号（用于丢弃过期异步响应，防止竞态覆盖）
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let tipReqSeq = 0

// 去除首尾空格后的搜索词
const trimmedSearch = computed(() => searchText.value.trim())
// 右侧字母索引条所需的字母数组（如 ['A', 'B', ...]）
const indexLetters = computed(() => CITY_GROUPS.map((g) => g.letter))
// 扁平化后的全国城市列表，方便搜索过滤
const allCities = computed(() => CITY_GROUPS.flatMap((g) => g.cities))

// 本地同步匹配城市（支持中文名和拼音包含匹配）
const matchedCities = computed(() => {
  const q = trimmedSearch.value.toLowerCase()
  if (!q) return []
  return allCities.value.filter(
    (c) => c.name.includes(trimmedSearch.value) || c.pinyin.includes(q)
  )
})

// 判断某个城市标签是否为当前选中态（忽略末尾“市”字差异）
const isCityActive = (city: string) => {
  if (!city) return !locationStore.currentCity
  return locationStore.currentCity.replace(/市$/, '') === city.replace(/市$/, '')
}

// 监听搜索词变化：300ms 防抖后调用远程地址联想接口，并通过 tipReqSeq 防止旧请求覆盖新结果
watch(trimmedSearch, (val) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  if (!val) {
    // 搜索词清空时递增序号，使仍在路上的旧请求失效
    tipReqSeq++
    addressTips.value = []
    tipLoading.value = false
    return
  }

  const seq = ++tipReqSeq
  tipLoading.value = true
  debounceTimer = setTimeout(async () => {
    try {
      const tips = await searchAddressTips(val, locationStore.currentCity)
      if (seq !== tipReqSeq) return
      addressTips.value = tips
    } catch {
      if (seq !== tipReqSeq) return
      addressTips.value = []
    } finally {
      if (seq === tipReqSeq) {
        tipLoading.value = false
      }
    }
  }, 300)
})

// 弹窗打开时懒加载已开通服务城市列表
const handleOpen = () => {
  if (locationStore.openCities.length === 0) {
    locationStore.fetchOpenCities()
  }
}

// 通知父组件关闭弹窗
const close = () => {
  emit('update:show', false)
}

// 选择纯城市（不带经纬度，传空字符串表示“全部城市”）
const chooseCity = (city: string) => {
  searchText.value = ''
  close()
  emit('select', { city })
}

// 选择具体地点联想项（携带经纬度与地点名，用于按距离排序）
const chooseAddressTip = (tip: AddressTip) => {
  const targetCity = tip.city || locationStore.currentCity || ''
  searchText.value = ''
  close()
  emit('select', {
    city: targetCity,
    lng: tip.lng,
    lat: tip.lat,
    addressName: tip.name
  })
}

// 点击重新定位：先关弹窗，再由父组件执行浏览器定位逻辑
const handleRelocate = () => {
  close()
  emit('relocate')
}

// 组件卸载前清理未执行的防抖定时器，避免内存泄漏
onBeforeUnmount(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
})
</script>

<style scoped lang="scss">
.city-popup-wrapper {
  :deep(.van-popup--bottom) {
    max-width: 750px;
    left: 0;
    right: 0;
    margin: 0 auto;
  }
}

.city-popup {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: #fff;

  .popup-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 28rpx 30rpx 12rpx;

    .popup-title {
      font-size: 32rpx;
      font-weight: 600;
      color: #333;
    }
  }

  .popup-body {
    flex: 1;
    overflow-y: auto;
    padding: 8rpx 56rpx 32rpx 28rpx;
  }

  .section-block {
    margin-bottom: 28rpx;
  }

  .section-label {
    font-size: 24rpx;
    color: #888;
    margin-bottom: 16rpx;

    &.inline {
      margin-bottom: 0;
    }
  }

  .locate-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background-color: #f8f8f8;
    border-radius: 12rpx;
    padding: 18rpx 20rpx;

    .locate-current {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;

      .locate-value {
        font-size: 26rpx;
        font-weight: 600;
        color: #333;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    .relocate-btn {
      display: inline-flex;
      align-items: center;
      gap: 6rpx;
      font-size: 24rpx;
      color: #ff9900;
      flex-shrink: 0;
      margin-left: 16rpx;
      cursor: pointer;
    }
  }

  .tag-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;

    .city-pill {
      padding: 12rpx 24rpx;
      border-radius: 10rpx;
      background-color: #f5f5f5;
      color: #333;
      font-size: 24rpx;
      cursor: pointer;

      &.active {
        background-color: rgba(255, 206, 44, 0.22);
        color: #d98200;
        font-weight: 600;
        border: 1px solid #ffce2c;
      }
    }
  }

  .tip-loading {
    padding: 32rpx 0;
    text-align: center;
  }

  .tip-list {
    .tip-item {
      display: flex;
      align-items: center;
      padding: 20rpx 8rpx;
      border-bottom: 1px solid #f2f2f2;
      cursor: pointer;

      .tip-icon {
        flex-shrink: 0;
        margin-right: 16rpx;
      }

      .tip-info {
        flex: 1;
        min-width: 0;

        .tip-name {
          font-size: 28rpx;
          color: #333;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .tip-addr {
          font-size: 22rpx;
          color: #999;
          margin-top: 4rpx;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .tip-city {
        font-size: 22rpx;
        color: #ff9900;
        flex-shrink: 0;
        margin-left: 12rpx;
      }
    }
  }

  .index-section {
    :deep(.van-index-bar__sidebar) {
      top: 60%;
      right: 8rpx;
      padding: 10rpx 4rpx;
      border-radius: 20rpx;
      background-color: rgba(245, 245, 245, 0.92);
    }

    :deep(.van-index-bar__index) {
      font-size: 20rpx;
      line-height: 30rpx;
      padding: 0 8rpx;
      color: #666;
    }

    :deep(.van-index-bar__index--active) {
      color: #ff9900;
      font-weight: 600;
    }
  }
}
</style>
