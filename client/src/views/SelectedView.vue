<template>
  <div class="container">
    <div class="header">
      <div class="nav-content">
        <SearchBar
          v-model="searchKeyword"
          placeholder="猫粮狗粮、宠物零食"
          @focus="handleSearchFocus"
          @blur="handleSearchBlur"
          @search="handleSearch"
          @clear="handleClearSearch"
        />
      </div>

      <div v-if="showSearchPanel" class="search-panel">
        <div v-if="searchHistory.length > 0" class="panel-group">
          <div class="panel-header">
            <span class="panel-title">搜索历史</span>
            <span class="panel-clear" @mousedown.prevent="clearHistory">
              <van-icon name="delete-o" size="14" />
              清空
            </span>
          </div>
          <div class="panel-tags">
            <span
              v-for="word in searchHistory"
              :key="word"
              class="panel-tag"
              @mousedown.prevent="applyQuickKeyword(word)"
            >
              {{ word }}
            </span>
          </div>
        </div>

        <div class="panel-group">
          <div class="panel-header">
            <span class="panel-title">热门搜索</span>
          </div>
          <div class="panel-tags">
            <span
              v-for="hot in hotKeywords"
              :key="hot"
              class="panel-tag hot"
              @mousedown.prevent="applyQuickKeyword(hot)"
            >
              {{ hot }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="content">
      <div class="category-section">
        <!-- 左侧分类 -->
        <div class="category-left">
          <div
            v-for="(item, index) in categories"
            :key="item.id"
            class="category-item"
            :class="{ active: currentCategory === index }"
            @click="swtichCategory(index, item.id)"
          >
            {{ item.category_name }}
          </div>
        </div>

        <!-- 右侧商品 -->
        <div class="category-right" @scroll="onRightScroll">
          <div class="category-title">
            {{
              activeKeyword
                ? `搜索“${activeKeyword}”的结果`
                : categories.length > 0
                  ? categories[currentCategory].category_name
                  : '暂无数据'
            }}
          </div>
          <div class="product-list">
            <div class="product-item" v-for="item in products" :key="item.id">
              <img
                :src="item.main_pic"
                :alt="item.name"
                class="product-image"
                @click="goProductDetail(item)"
              />
              <div class="product-info">
                <span class="product-name">{{ item.name }}</span>
                <div class="price-row">
                  <span class="product-price">￥{{ item.price }}</span>
                  <div class="add-cart" @click="addCart(item)">
                    <van-icon name="shopping-cart-o" color="#fff" size="18" />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <van-empty
            v-if="!loadingMore && products.length === 0"
            description="未找到相关商品"
          />
        </div>
      </div>
    </div>

    <ProductSpecPopup
      :show="show"
      :product="selProduct"
      @close="handleClose"
      :show-ok="false"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { get } from '@/utils/http'
import type { CategoryItem, ProductItem } from '@/types'
import ProductSpecPopup from '@/components/ProductSpecPopup.vue'
import SearchBar from '@/components/SearchBar.vue'

const router = useRouter()
const searchKeyword = ref<string>('')
const activeKeyword = ref<string>('')
const HISTORY_STORAGE_KEY = 'product_search_history'
const hotKeywords = ['猫粮', '冻干', '狗粮', '玩具', '湿巾']
const showSearchPanel = ref<boolean>(false)
let blurTimer: ReturnType<typeof setTimeout> | null = null

function loadSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

const searchHistory = ref<string[]>(loadSearchHistory())

const saveSearchHistory = (word: string) => {
  const trimmed = word.trim()
  if (!trimmed) return
  const next = [trimmed, ...searchHistory.value.filter((item) => item !== trimmed)].slice(0, 8)
  searchHistory.value = next
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next))
}

const clearHistory = () => {
  searchHistory.value = []
  localStorage.removeItem(HISTORY_STORAGE_KEY)
}

const handleSearchFocus = () => {
  if (blurTimer) {
    clearTimeout(blurTimer)
    blurTimer = null
  }
  showSearchPanel.value = true
}

const handleSearchBlur = () => {
  blurTimer = setTimeout(() => {
    showSearchPanel.value = false
  }, 120)
}

// 获取左侧菜单分类
const currentPage = ref<number>(1)
const categories = ref<CategoryItem[]>([])
const getCategories = async () => {
  try {
    const data = await get<{ category: CategoryItem[] }>('/select/category')
    categories.value = data.category || []
    if (categories.value.length > 0) {
      getProducts(currentPage.value, categories.value[0].id)
    }
  } catch (error) {
    console.error('获取失败', error)
  }
}

// 获取商品列表
const products = ref<ProductItem[]>([])
const totalPages = ref<number>(0)
const loadingMore = ref<boolean>(false)
let productsReqSeq = 0

const getProducts = async (page: number, category_id?: number) => {
  const seq = ++productsReqSeq
  loadingMore.value = true
  try {
    const queryParams: Record<string, string | number> = { page, pageSize: 10 }
    if (activeKeyword.value) {
      queryParams.keyword = activeKeyword.value
    } else if (category_id) {
      queryParams.category_id = category_id
    }
    const data = await get<{
      products: ProductItem[]
      pagination: { totalPages: number }
    }>('/select/products', queryParams)
    if (seq !== productsReqSeq) return
    if (page === 1) {
      products.value = data.products || []
    } else {
      products.value = [...products.value, ...(data.products || [])]
    }
    totalPages.value = data.pagination.totalPages
    currentPage.value = page
  } catch (error) {
    if (seq !== productsReqSeq) return
    console.error(error)
  } finally {
    if (seq === productsReqSeq) {
      loadingMore.value = false
    }
  }
}

// 设置高亮效果
const currentCategory = ref<number>(0)
const swtichCategory = (index: number, category_id: number) => {
  currentCategory.value = index
  searchKeyword.value = ''
  activeKeyword.value = ''
  currentPage.value = 1
  products.value = []
  getProducts(currentPage.value, category_id)
}

const handleSearch = () => {
  const trimmed = searchKeyword.value.trim()
  activeKeyword.value = trimmed
  showSearchPanel.value = false
  if (trimmed) {
    saveSearchHistory(trimmed)
  }
  currentPage.value = 1
  products.value = []
  const catId = categories.value[currentCategory.value]?.id
  getProducts(1, catId)
}

const applyQuickKeyword = (word: string) => {
  searchKeyword.value = word
  handleSearch()
}

const handleClearSearch = () => {
  searchKeyword.value = ''
  activeKeyword.value = ''
  showSearchPanel.value = false
  currentPage.value = 1
  products.value = []
  const catId = categories.value[currentCategory.value]?.id
  if (catId) {
    getProducts(1, catId)
  }
}

// 右侧列表滚动触底加载下一页
const onRightScroll = (e: Event) => {
  const el = e.target as HTMLElement
  if (!el || loadingMore.value) return
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 20) {
    if (currentPage.value < totalPages.value) {
      const catId = categories.value[currentCategory.value]?.id
      if (activeKeyword.value || catId) {
        getProducts(currentPage.value + 1, catId)
      }
    }
  }
}

// 规格弹窗
const show = ref<boolean>(false)
const selProduct = ref<ProductItem>({} as ProductItem)
const addCart = (product: ProductItem) => {
  show.value = true
  selProduct.value = product
}

const handleClose = () => {
  show.value = false
}

// 跳转到详情页
const goProductDetail = (product: ProductItem) => {
  router.push({
    path: '/product-detail',
    query: { product: JSON.stringify(product) }
  })
}

onMounted(() => {
  getCategories()
})

onBeforeUnmount(() => {
  if (blurTimer) {
    clearTimeout(blurTimer)
    blurTimer = null
  }
})
</script>

<style lang="scss" scoped>
.container {
  background-color: #f7f7f7;
  .header {
    position: relative;
    z-index: 50;
    background-color: $uni-color-primary;
    width: 100%;
    .nav-content {
      height: 112rpx;
      display: flex;
      align-items: center;
      padding: 0 24rpx;
      box-sizing: border-box;
    }

    .search-panel {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background-color: #fff;
      padding: 24rpx 30rpx 28rpx;
      border-radius: 0 0 20rpx 20rpx;
      box-shadow: 0 12rpx 28rpx rgba(0, 0, 0, 0.1);
      z-index: 100;

      .panel-group + .panel-group {
        margin-top: 24rpx;
      }

      .panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 16rpx;

        .panel-title {
          font-size: 24rpx;
          font-weight: 600;
          color: #666;
        }

        .panel-clear {
          display: inline-flex;
          align-items: center;
          gap: 4rpx;
          font-size: 22rpx;
          color: #999;
          cursor: pointer;
        }
      }

      .panel-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 14rpx;

        .panel-tag {
          padding: 10rpx 22rpx;
          border-radius: 999px;
          background-color: #f5f5f5;
          color: #333;
          font-size: 24rpx;
          cursor: pointer;

          &.hot {
            background-color: rgba(255, 206, 44, 0.16);
            color: #b87300;
          }
        }
      }
    }
  }
  .content {
    .category-section {
      background-color: #fff;
      border-radius: 16rpx;
      height: calc(100vh - 210rpx);
      display: flex;
      .category-left {
        width: 180rpx;
        height: 100%;
        overflow-y: auto;
        background-color: #f7f7f7;
        flex-shrink: 0;
        .category-item {
          height: 100rpx;
          line-height: 100rpx;
          text-align: center;
          font-size: 28rpx;
          color: $uni-text-color;
          border-bottom: 1px solid #eee;
          position: relative;
          cursor: pointer;
          &.active {
            background-color: #fff;
            color: $uni-color-primary;
            font-weight: bold;
            &::before {
              content: '';
              position: absolute;
              width: 6rpx;
              height: 36rpx;
              left: 0;
              top: 50%;
              transform: translateY(-50%);
              background-color: $uni-color-primary;
              border-radius: 0 4rpx 4rpx 0;
            }
          }
        }
      }
      .category-right {
        flex: 1;
        height: 100%;
        overflow-y: auto;
        padding: 20rpx;
        .category-title {
          font-size: 32rpx;
          font-weight: bold;
          margin-bottom: 20rpx;
          padding: 0 10rpx;
        }
        .product-list {
          display: flex;
          flex-wrap: wrap;
          .product-item {
            width: calc(50% - 20rpx);
            margin: 10rpx;
            padding: 10rpx;
            box-sizing: border-box;
            border-radius: 12rpx;
            overflow: hidden;
            box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.2);
            .product-image {
              width: 100%;
              height: 200rpx;
              object-fit: cover;
              display: block;
              cursor: pointer;
            }
            .product-info {
              padding: 16rpx;
              .product-name {
                font-size: 24rpx;
                color: #333;
                display: block;
                margin-bottom: 8rpx;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                width: 100%;
                line-height: 1.4;
              }
              .price-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                .product-price {
                  font-size: 26rpx;
                  color: $uni-color-primary;
                  font-weight: bold;
                }
                .add-cart {
                  width: 48rpx;
                  height: 48rpx;
                  background-color: $uni-color-primary;
                  border-radius: 50%;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  cursor: pointer;
                }
              }
            }
          }
        }
      }
    }
  }
}
</style>
