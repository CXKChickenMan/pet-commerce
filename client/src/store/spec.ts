import { defineStore } from 'pinia'
import { ref } from 'vue'

// 商品规格、规格 ID 数组与数量临时状态管理
export const useSpecStore = defineStore('spec', () => {
  const specText = ref<string>('') // 已选规格拼接字符串
  const specIds = ref<number[]>([]) // 已选规格值 ID 数组，供后端算价接口使用
  const count = ref<number>(1) // 选中商品数量
  const total = ref<number>(0) // 计算后的总价

  function setSpec(spec: string) {
    specText.value = spec
  }

  function setSpecIds(ids: number[]) {
    specIds.value = ids
  }

  function setCount(num: number) {
    count.value = num
  }

  function setTotal(num: number) {
    total.value = num
  }

  return { specText, setSpec, specIds, setSpecIds, count, setCount, total, setTotal }
})
