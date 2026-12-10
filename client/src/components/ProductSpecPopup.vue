<template>
  <!-- 底部商品规格选择弹窗：支持点击关闭图标或遮罩层关闭 -->
  <van-popup
    :show="show"
    position="bottom"
    round
    closeable
    @close="handleClose"
    @click-overlay="handleClose"
  >
    <div class="spec-popup">
      <!-- 顶部商品预览区：商品主图、实时计算总价、已选规格文案 -->
      <div class="popup-header">
        <img class="product-img" :src="product.main_pic" :alt="product.name" />
        <div class="product-info">
          <div class="price">￥{{ finalPrice }}</div>
          <div class="selected">
            已选：{{ specList.length ? selectedSpec || '请选择规格' : '默认规格' }}
          </div>
        </div>
      </div>

      <!-- 多规格分组选择区（有规格配置时展示） -->
      <div class="spec-content" v-if="specList.length > 0">
        <div class="spec-group" v-for="group in specList" :key="group.attr_id">
          <div class="group-title">{{ group.attr_name }}</div>
          <div class="spec-items">
            <div
              class="spec-item"
              v-for="item in group.values"
              :key="item.value_id"
              :class="{ active: selectedSpecs[group.attr_id] === item.value_id }"
              @click="selectSpec(group.attr_id, item.value_id, item.value)"
            >
              {{ item.value }}
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作栏：数量步进器 + 确定（仅详情页显示）+ 加购 -->
      <div class="popup-footer">
        <div class="quantity">
          <span>数量</span>
          <div class="quantity-control">
            <div class="minus" @click="decrease">-</div>
            <div class="count">{{ quantity }}</div>
            <div class="plus" @click="increase">+</div>
          </div>
        </div>
        <template v-if="effectiveMode === 'both'">
          <div class="confirm-btn secondary" @click="confirmSpec">加购</div>
          <div class="confirm-ok" @click="handleOk">立即购买</div>
        </template>
        <div v-else-if="effectiveMode === 'buy'" class="confirm-ok" @click="handleOk">确定</div>
        <div v-else class="confirm-btn" @click="confirmSpec">
          {{ props.mode === 'cart' ? '确定' : '加购' }}
        </div>
      </div>
    </div>
  </van-popup>
</template>

<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { get, post } from '@/utils/http'
import { getStorage } from '@/utils/storage'
import { useSpecStore } from '@/store/spec'
import { toast } from '@/utils/feedback'
import type { OrderProductItem, ProductItem, SpecGroup } from '@/types'

const router = useRouter()
const specStore = useSpecStore()

// 接收父组件传入的弹窗显隐、当前商品对象，以及按钮模式（both: 加购+立即购买, cart: 仅加购, buy: 仅立即购买）
const props = defineProps<{
  show: boolean
  product: ProductItem
  showOk?: boolean
  mode?: 'both' | 'cart' | 'buy'
}>()

const effectiveMode = computed<'both' | 'cart' | 'buy'>(() => {
  if (props.mode) return props.mode
  return props.showOk ? 'both' : 'cart'
})

// 通知父组件关闭弹窗
const emit = defineEmits<{
  (e: 'close'): void
}>()

// 当前商品的规格属性分组列表
const specList = ref<SpecGroup[]>([])

// 根据商品 ID 拉取规格列表
const getSpec = async () => {
  if (!props.product?.id) return
  try {
    const res = await get<SpecGroup[]>('/cart/spec', { product_id: props.product.id })
    specList.value = res || []
  } catch (error) {
    console.log(error)
  }
}

// 监听弹窗打开：每次打开时重置数量为 1，并重新拉取当前商品的规格
watch(
  () => props.show,
  (newVal) => {
    if (newVal) {
      quantity.value = 1
      getSpec()
    }
  }
)

// 记录每个规格组已选中的 value_id 与文案，以及拼接后的展示文本
const selectedSpecs = reactive<Record<string, number>>({})
const selectedTexts = reactive<Record<string, string>>({})
const selectedSpec = ref<string>('')

// 选中某个规格项，更新对应分组的 ID 与文案
const selectSpec = (attr_id: number, value_id: number, value: string) => {
  selectedSpecs[attr_id] = value_id
  selectedTexts[attr_id] = value
  selectedSpec.value = Object.values(selectedTexts).join(',')
}

// 关闭弹窗并清空已选规格状态，避免切换商品时串数据
const handleClose = () => {
  emit('close')
  Object.keys(selectedSpecs).forEach((key) => delete selectedSpecs[key])
  Object.keys(selectedTexts).forEach((key) => delete selectedTexts[key])
  selectedSpec.value = ''
}

// 商品数量（限制 1~99，与后端校验一致）
const quantity = ref<number>(1)
const increase = () => {
  if (quantity.value < 99) {
    quantity.value++
  }
}
const decrease = () => {
  if (quantity.value > 1) {
    quantity.value--
  }
}

// 将金额或倍率乘以 100 并四舍五入取整，消除浮点误差
const toScaledInt = (val: string | number | undefined): number => {
  const num = Number(val ?? 0)
  return Number.isFinite(num) ? Math.round(num * 100) : 0
}

// 计算单价与展示总价（先乘 100 转整数连乘，再统一除回并四舍五入，与后端 pricingService 对齐）
const unitPrice = computed(() => {
  let numerator = BigInt(toScaledInt(props.product.price))
  let denominator = 1n
  if (specList.value.length) {
    specList.value.forEach((group) => {
      const selected = group.values.find((item) => selectedSpecs[group.attr_id] === item.value_id)
      if (selected?.multiple !== undefined && selected?.multiple !== null) {
        numerator *= BigInt(toScaledInt(selected.multiple))
        denominator *= 100n
      }
    })
  }
  const cents = Number((numerator * 2n + denominator) / (2n * denominator))
  return Number((cents / 100).toFixed(2))
})

// 根据单价与购买数量计算展示总价（先转“分”再乘数量，避免浮点误差）
const finalPrice = computed(() => {
  const unitCents = Math.round(unitPrice.value * 100)
  return Number(((unitCents * quantity.value) / 100).toFixed(2))
})

// 校验所有规格分组是否均已选择（无规格商品直接放行）
const validateSpecSelection = (): boolean => {
  if (specList.value.length === 0) return true
  const allSelected = specList.value.every((group) => selectedSpecs[group.attr_id])
  if (!allSelected) {
    toast('请选择完整规格')
    return false
  }
  return true
}

// 按规格组顺序提取已选中的 value_id 数组，传给后端算价/加购接口
const getSelectedSpecIds = (): number[] => {
  return specList.value
    .map((group) => selectedSpecs[group.attr_id])
    .filter((id): id is number => Boolean(id))
}

// 调用加入购物车接口（仅传 product_id / spec_ids / count，由后端统一查库算价）
const confirmSpec = async () => {
  if (!validateSpecSelection()) return

  const accessToken = getStorage<string>('accessToken', '')
  if (!accessToken) {
    handleClose()
    router.push('/login')
    return
  }

  try {
    await post('/cart', {
      product_id: props.product.id,
      spec_ids: getSelectedSpecIds(),
      count: quantity.value
    })
    toast('加购成功')
    specStore.setSpec('')
    specStore.setSpecIds([])
    specStore.setCount(1)
    handleClose()
  } catch (error) {
    console.error(error)
  }
}

// 点击确定按钮：校验规格与登录态，将规格同步到 Pinia 并立即跳转订单结算页
const handleOk = () => {
  if (!validateSpecSelection()) return

  const accessToken = getStorage<string>('accessToken', '')
  if (!accessToken) {
    handleClose()
    router.push('/login')
    return
  }

  const specIds = getSelectedSpecIds()
  const specText = specList.value.length > 0 ? selectedSpec.value : '默认规格'
  specStore.setSpec(specText)
  specStore.setSpecIds(specIds)
  specStore.setCount(quantity.value)
  specStore.setTotal(unitPrice.value)

  const selPro: OrderProductItem[] = [
    {
      count: quantity.value,
      main_pic: props.product.main_pic,
      name: props.product.name,
      price: unitPrice.value || props.product.price,
      product_id: props.product.id,
      spec: specText === '默认规格' ? '' : specText,
      spec_ids: specIds
    }
  ]
  handleClose()
  router.push({
    path: '/order',
    query: { mode: 'direct', selPro: JSON.stringify(selPro) }
  })
}
</script>

<style lang="scss" scoped>
.spec-popup {
  padding: 30rpx;

  .popup-header {
    display: flex;
    align-items: center;
    margin-bottom: 30rpx;

    .product-img {
      width: 160rpx;
      height: 160rpx;
      object-fit: cover;
      border-radius: 12rpx;
      margin-right: 20rpx;
    }

    .product-info {
      flex: 1;

      .price {
        color: #ff4d4f;
        font-size: 36rpx;
        font-weight: bold;
        margin-bottom: 10rpx;
      }

      .selected {
        color: #666;
        font-size: 28rpx;
      }
    }
  }

  .spec-content {
    max-height: 600rpx;
    overflow-y: auto;

    .spec-group {
      margin-bottom: 30rpx;

      .group-title {
        font-size: 28rpx;
        color: #333;
        margin-bottom: 20rpx;
      }

      .spec-items {
        display: flex;
        flex-wrap: wrap;
        gap: 20rpx;

        .spec-item {
          padding: 10rpx 30rpx;
          border: 2rpx solid #ddd;
          border-radius: 30rpx;
          font-size: 26rpx;
          color: #666;
          cursor: pointer;

          &.active {
            color: #ffce2c;
            border-color: $uni-color-primary;
            background-color: rgba(255, 206, 44, 0.1);
          }
        }
      }
    }
  }

  .popup-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-top: 30rpx;
    padding-top: 30rpx;
    border-top: 2rpx solid #eee;

    .quantity {
      display: flex;
      align-items: center;

      span {
        margin-right: 20rpx;
        font-size: 28rpx;
        color: #333;
      }

      .quantity-control {
        display: flex;
        align-items: center;

        .minus,
        .plus {
          width: 60rpx;
          height: 60rpx;
          border: 2rpx solid #ddd;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 32rpx;
          cursor: pointer;
          user-select: none;
        }

        .count {
          width: 80rpx;
          height: 60rpx;
          text-align: center;
          border-top: 2rpx solid #ddd;
          border-bottom: 2rpx solid #ddd;
          line-height: 60rpx;
        }
      }
    }

    .confirm-btn {
      width: 220rpx;
      height: 80rpx;
      background-color: $uni-color-primary;
      color: #fff;
      border-radius: 40rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      cursor: pointer;

      &.secondary {
        width: 140rpx;
        background-color: transparent;
        border: $uni-color-primary 1px solid;
        color: $uni-color-primary;
        border-radius: 80rpx;
      }
    }
    .confirm-ok {
      width: 220rpx;
      height: 80rpx;
      background-color: $uni-color-primary;
      color: #fff;
      border-radius: 40rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28rpx;
      font-weight: 600;
      cursor: pointer;
    }
  }
}
</style>
