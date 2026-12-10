<template>
  <div class="address-page">
    <PageHeader title="地址管理" />
    <!-- 地址列表 -->
    <div class="address-list" v-if="addressList.length">
      <div
        class="address-item"
        v-for="item in addressList"
        :key="item.id"
        @click="selectAddress(item)"
      >
        <div class="address-info">
          <div class="contact-info">
            <span class="name">{{ item.name }}</span>
            <span class="phone">{{ item.phone }}</span>
            <span class="default-tag" v-if="item.is_default">默认</span>
          </div>
          <div class="address-detail">
            {{ item.province }}{{ item.city }}{{ item.district }}{{ item.detail }}
          </div>
        </div>
        <div class="address-actions">
          <div class="action-btn" @click.stop="editAddress(item)">
            <van-icon name="edit" size="18" color="#666" />
          </div>
          <div class="action-btn" @click.stop="deleteAddress(item.id)">
            <van-icon name="delete-o" size="18" color="#666" />
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div class="empty-state" v-else>
      <van-icon name="location-o" size="60" color="#ccc" />
      <span class="empty-text">您还未添加收货地址哦~</span>
    </div>

    <div class="add-btn" @click="showAddressPopup">
      <van-icon name="plus" size="20" color="#fff" />
      <span>新增收货地址</span>
    </div>

    <!-- 地址编辑弹窗 -->
    <van-popup v-model:show="showPopup" position="bottom" round closeable @close="closePopup">
      <div class="address-form">
        <div class="form-title">{{ isEdit ? '编辑地址' : '新增地址' }}</div>
        <div class="form-item">
          <span class="label">收货人</span>
          <van-field
            v-model="addressForm.name"
            placeholder="请输入收货人姓名"
            :border="false"
            class="input"
          />
        </div>
        <div class="form-item">
          <span class="label">手机号</span>
          <van-field
            v-model="addressForm.phone"
            placeholder="请输入手机号"
            type="digit"
            maxlength="11"
            :border="false"
            class="input"
          />
        </div>
        <div class="form-item" @click="showRegionPicker">
          <span class="label">所在地区</span>
          <div class="region-display">
            <span v-if="addressForm.region.length">{{ addressForm.region.join(' ') }}</span>
            <span v-else>请选择所在地区</span>
            <van-icon name="arrow" size="16" color="#999" class="right" />
          </div>
        </div>
        <div class="form-item">
          <span class="label">详细地址</span>
          <van-field
            v-model="addressForm.detail"
            type="textarea"
            rows="2"
            placeholder="请输入详细地址"
            :border="false"
            class="textarea"
          />
        </div>
        <div class="form-item">
          <span class="def">设为默认地址</span>
          <van-switch
            :model-value="addressForm.is_default === 1"
            active-color="#ffce2c"
            @update:model-value="(val: boolean) => (addressForm.is_default = val ? 1 : 0)"
          />
        </div>
        <div class="form-actions">
          <div class="cancel-btn" @click="closePopup">取消</div>
          <div class="save-btn" @click="saveAddress">保存</div>
        </div>
      </div>
    </van-popup>

    <!-- 省市区联动 -->
    <van-popup v-model:show="show" position="bottom" round>
      <van-picker
        :columns="regionColumns"
        @confirm="confirm"
        @cancel="cancel"
      />
    </van-popup>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, reactive, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRoute, useRouter } from 'vue-router'
import { del, get, post, put } from '@/utils/http'
import { confirmDialog, toast } from '@/utils/feedback'
import { useAddressStore } from '@/store/address'
import type { AddressItem } from '@/types'

interface AddressForm {
  name: string
  phone: string
  region: string[]
  detail: string
  is_default: 1 | 0
}

const route = useRoute()
const router = useRouter()
const addressStore = useAddressStore()

const flag = ref<string>('')
const addressList = ref<AddressItem[]>([])

const getAddressList = async () => {
  try {
    const result = await get<AddressItem[]>('/address')
    addressList.value = result || []
  } catch (error) {
    console.log(error)
  }
}

onMounted(() => {
  getAddressList()
  flag.value = route.query.flag ? String(route.query.flag) : ''
})

const deleteAddress = async (id: number) => {
  const confirmed = await confirmDialog('提示', '确认要删除这个地址吗？')
  if (!confirmed) return
  try {
    await del(`/address/${id}`)
    toast('删除成功')
    getAddressList()
  } catch (error) {
    console.log(error)
  }
}

// 省市区级联数据结构（与原页面保持一致的省市区选项）
const rawProvinces = ['山东省', '北京市', '广东省', '江苏省']
const rawCities = [
  ['青岛市', '济南市', '威海市', '烟台市'],
  ['北京市'],
  ['广州市', '深圳市', '珠海市'],
  ['南京市', '苏州市', '无锡市']
]
const rawDistricts = [
  ['市南区', '市北区', '崂山区', '李沧区'],
  ['历下区', '市中区', '槐荫区', '天桥区'],
  ['环翠区', '文登区', '荣成市', '乳山市'],
  ['芝罘区', '福山区', '牟平区', '莱山区'],
  ['东城区', '西城区', '朝阳区', '海淀区', '丰台区'],
  ['越秀区', '海珠区', '荔湾区', '天河区'],
  ['福田区', '罗湖区', '南山区', '盐田区'],
  ['香洲区', '斗门区', '金湾区'],
  ['玄武区', '秦淮区', '建邺区', '鼓楼区'],
  ['姑苏区', '虎丘区', '吴中区', '相城区'],
  ['梁溪区', '锡山区', '惠山区', '滨湖区']
]

let districtOffset = 0
const regionColumns = rawProvinces.map((prov, pIdx) => ({
  text: prov,
  value: prov,
  children: rawCities[pIdx].map((city) => {
    const districts = rawDistricts[districtOffset++] || []
    return {
      text: city,
      value: city,
      children: districts.map((d) => ({ text: d, value: d }))
    }
  })
}))

const show = ref(false)
const confirm = ({ selectedValues }: { selectedValues: string[] }) => {
  show.value = false
  addressForm.region = selectedValues
}
const cancel = () => {
  show.value = false
}

// 地址编辑弹窗
const showPopup = ref<boolean>(false)
const isEdit = ref<boolean>(false)
const currentId = ref<number | null>(null)

const addressForm = reactive<AddressForm>({
  name: '',
  phone: '',
  region: [],
  detail: '',
  is_default: 0
})

const resetForm = () => {
  addressForm.name = ''
  addressForm.phone = ''
  addressForm.region = []
  addressForm.detail = ''
  addressForm.is_default = 0
}

const showAddressPopup = () => {
  isEdit.value = false
  showPopup.value = true
}

const closePopup = () => {
  showPopup.value = false
  resetForm()
}

const editAddress = (item: AddressItem) => {
  isEdit.value = true
  currentId.value = item.id
  addressForm.name = item.name
  addressForm.phone = item.phone
  addressForm.region = [item.province, item.city, item.district]
  addressForm.detail = item.detail
  addressForm.is_default = item.is_default ? 1 : 0
  showPopup.value = true
}

const showRegionPicker = () => {
  show.value = true
}

const saveAddress = async () => {
  if (
    !addressForm.name.trim() ||
    !addressForm.phone.trim() ||
    !addressForm.region.length ||
    !addressForm.detail.trim()
  ) {
    toast('地址信息不能为空')
    return
  }
  if (!/^1[3-9]\d{9}$/.test(addressForm.phone.trim())) {
    toast('联系电话格式不正确')
    return
  }
  const payload = {
    name: addressForm.name.trim(),
    phone: addressForm.phone.trim(),
    province: addressForm.region[0],
    city: addressForm.region[1],
    district: addressForm.region[2],
    detail: addressForm.detail.trim(),
    is_default: addressForm.is_default
  }
  try {
    if (isEdit.value && currentId.value) {
      await put(`/address/${currentId.value}`, payload)
    } else {
      await post('/address', payload)
    }
    toast(isEdit.value ? '编辑成功' : '新增成功')
    closePopup()
    getAddressList()
  } catch (error) {
    console.log(error)
  }
}

const selectAddress = (item: AddressItem) => {
  if (flag.value) {
    addressStore.setSelectedAddress(item)
    router.back()
  }
}
</script>

<style lang="scss" scoped>
.address-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 140rpx;
  .address-list {
    .address-item {
      background-color: #fff;
      margin-bottom: 20rpx;
      padding: 30rpx;
      display: flex;
      align-items: center;
      .address-info {
        flex: 1;
        .contact-info {
          margin-bottom: 10rpx;
          .name {
            font-size: 32rpx;
            font-weight: bold;
            color: #333;
            margin-right: 20rpx;
          }
          .phone {
            font-size: 28rpx;
            color: #666;
            margin-right: 20rpx;
          }
          .default-tag {
            background-color: #ffce2c;
            color: #fff;
            font-size: 24rpx;
            padding: 4rpx 12rpx;
            border-radius: 6rpx;
          }
        }
        .address-detail {
          font-size: 28rpx;
          color: #666;
          line-height: 1.4;
        }
      }

      .address-actions {
        display: flex;
        .action-btn {
          width: 60rpx;
          height: 60rpx;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: #f5f5f5;
          border-radius: 50%;
          margin-right: 16rpx;
          cursor: pointer;
        }
      }
    }
  }
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 100rpx 0;
    .empty-text {
      margin-top: 20rpx;
      font-size: 28rpx;
      color: #999;
    }
  }
  .add-btn {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    max-width: 750px;
    margin: 0 auto;
    height: 120rpx;
    background-color: #ffce2c;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32rpx;
    font-weight: bold;
    cursor: pointer;
    span {
      margin-left: 16rpx;
    }
  }
}
.address-form {
  padding: 20rpx 24rpx 40rpx;
  .form-title {
    font-size: 36rpx;
    font-weight: bold;
    color: #333;
    text-align: center;
    margin-bottom: 30rpx;
    margin-top: 10rpx;
  }
  .form-item {
    display: flex;
    align-items: center;
    padding: 20rpx 0;
    border-bottom: 1rpx solid #eee;
    .label {
      width: 160rpx;
      font-size: 28rpx;
      color: #333;
      margin-left: 20rpx;
      flex-shrink: 0;
    }
    .input,
    .textarea {
      flex: 1;
      padding: 0;
    }
    .def {
      margin: 0 20rpx;
      font-size: 28rpx;
      color: #333;
    }
    .region-display {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 28rpx;
      color: #333;
      cursor: pointer;
      span {
        color: #666;
      }
      .right {
        margin-right: 20rpx;
      }
    }
  }
  .form-actions {
    display: flex;
    margin-top: 40rpx;
    gap: 16rpx;
    .cancel-btn,
    .save-btn {
      flex: 1;
      height: 80rpx;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 32rpx;
      font-weight: bold;
      border-radius: 40rpx;
      cursor: pointer;
    }
    .cancel-btn {
      background-color: #f5f5f5;
      color: #666;
    }
    .save-btn {
      background-color: #ffce2c;
      color: #fff;
    }
  }
}
</style>
