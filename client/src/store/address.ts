import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AddressItem } from '@/types'

// 结算流程中临时选中的收货地址状态管理
export const useAddressStore = defineStore('address', () => {
  const selectedAddress = ref<AddressItem | null>(null)

  function setSelectedAddress(item: AddressItem) {
    selectedAddress.value = item
  }

  function clearSelectedAddress() {
    selectedAddress.value = null
  }

  return {
    selectedAddress,
    setSelectedAddress,
    clearSelectedAddress
  }
})
