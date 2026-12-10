<template>
  <div class="page">
    <!-- 用户信息模块 -->
    <div class="user-info">
      <div class="avatar-placeholder" @click="openEditProfile">
        <img :src="avatar" alt="头像" @error="onAvatarError" />
      </div>
      <div class="user-detail">
        <span class="username">{{ userInfo ? nickName : '用户暂未登录' }}</span>
        <span class="user-phone" v-if="userInfo?.phone">{{ userInfo.phone }}</span>
        <span class="user-level" @click="handleLogin" v-if="!userInfo">点击去登录</span>
      </div>
      <div v-if="userInfo" class="edit-profile-btn" @click="openEditProfile">
        <van-icon name="edit" size="14" />
        <span>编辑资料</span>
      </div>
    </div>

    <!-- 我的订单 -->
    <div class="order-section">
      <div class="section-header" @click="goOrders()">
        <span>我的订单</span>
        <span class="more">查看全部 &gt; </span>
      </div>
      <div class="order-types">
        <div class="order-item" @click="goOrders('PENDING')">
          <img src="/static/modules/mine/待付款.png" alt="待付款" />
          <span>待付款</span>
        </div>
        <div class="order-item" @click="goOrders('PAID')">
          <img src="/static/modules/mine/待服务.png" alt="已支付" />
          <span>已支付</span>
        </div>
        <div class="order-item" @click="goOrders('CANCELLED')">
          <img src="/static/modules/mine/退款.png" alt="已取消" />
          <span>已取消</span>
        </div>
        <div class="order-item" @click="goOrders('CLOSED')">
          <img src="/static/modules/mine/待评价.png" alt="已关闭" />
          <span>已关闭</span>
        </div>
      </div>
    </div>

    <van-cell-group>
      <van-cell title="地址管理" is-link @click="goAddress" />
      <van-cell v-if="userInfo" title="编辑资料" is-link @click="openEditProfile" />
      <van-cell v-if="userInfo" :title="userInfo.hasPassword ? '修改登录密码' : '设置登录密码'" is-link @click="openPasswordPopup" />
      <van-cell v-if="userInfo" title="退出登录" is-link @click="handleLogout" />
    </van-cell-group>

    <div class="profile-popup-wrapper">
      <van-popup v-model:show="showEditPopup" position="bottom" round>
        <div class="profile-popup">
          <div class="popup-header">
            <span class="popup-title">编辑个人资料</span>
            <van-icon name="cross" size="20" color="#666" @click="showEditPopup = false" />
          </div>

          <div class="avatar-preview-box">
            <img :src="editForm.avatar || DEFAULT_AVATAR" alt="当前头像预览" />
          </div>

          <div class="form-item">
            <div class="form-label">选择默认头像或上传本地照片</div>
            <div class="avatar-options">
              <div
                v-for="item in presetAvatars"
                :key="item"
                class="avatar-option"
                :class="{ active: editForm.avatar === item }"
                @click="editForm.avatar = item"
              >
                <img :src="item" alt="预设头像" />
              </div>

              <van-uploader
                accept="image/*"
                :max-size="2 * 1024 * 1024"
                :preview-image="false"
                :after-read="handleAvatarUpload"
                @oversize="onAvatarOversize"
              >
                <div class="upload-avatar-btn">
                  <van-loading v-if="uploadingAvatar" size="18" color="#ff9900" />
                  <template v-else>
                    <van-icon name="plus" size="18" color="#666" />
                    <span>上传</span>
                  </template>
                </div>
              </van-uploader>
            </div>
          </div>

          <div class="form-item">
            <div class="form-label">用户昵称</div>
            <van-field
              v-model="editForm.nickname"
              maxlength="30"
              placeholder="请输入昵称"
              clearable
              class="profile-field"
            />
          </div>

          <van-button
            block
            round
            type="primary"
            color="#ffce2c"
            :loading="savingProfile"
            class="save-btn"
            @click="saveProfile"
          >
            保存修改
          </van-button>
        </div>
      </van-popup>

      <!-- 设置/修改登录密码弹窗（首次直接设两次；已有密码时需先验原密码） -->
      <van-popup v-model:show="showPasswordPopup" position="bottom" round>
        <div class="profile-popup">
          <div class="popup-header">
            <span class="popup-title">{{ userInfo?.hasPassword ? '修改登录密码' : '设置登录密码' }}</span>
            <van-icon name="cross" size="20" color="#666" @click="showPasswordPopup = false" />
          </div>

          <div v-if="userInfo?.hasPassword" class="form-item">
            <div class="form-label">原密码</div>
            <van-field
              v-model="passwordForm.oldPassword"
              :type="showOldPassword ? 'text' : 'password'"
              maxlength="20"
              placeholder="请输入当前登录密码"
              :right-icon="showOldPassword ? 'eye-o' : 'closed-eye'"
              class="profile-field"
              @click-right-icon="showOldPassword = !showOldPassword"
            />
          </div>

          <div class="form-item">
            <div class="form-label">新密码</div>
            <van-field
              v-model="passwordForm.password"
              :type="showNewPassword ? 'text' : 'password'"
              maxlength="20"
              placeholder="请输入 6-20 位登录密码"
              :right-icon="showNewPassword ? 'eye-o' : 'closed-eye'"
              class="profile-field"
              @click-right-icon="showNewPassword = !showNewPassword"
            />
          </div>

          <div class="form-item">
            <div class="form-label">确认新密码</div>
            <van-field
              v-model="passwordForm.confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              maxlength="20"
              placeholder="请再次输入密码"
              :right-icon="showConfirmPassword ? 'eye-o' : 'closed-eye'"
              class="profile-field"
              @click-right-icon="showConfirmPassword = !showConfirmPassword"
            />
          </div>

          <van-button
            block
            round
            type="primary"
            color="#ffce2c"
            :loading="savingPassword"
            class="save-btn"
            @click="savePassword"
          >
            确认保存
          </van-button>
        </div>
      </van-popup>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onActivated, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { UploaderFileListItem } from 'vant'
import { post, put } from '@/utils/http'
import { getStorage, removeStorage, setStorage } from '@/utils/storage'
import { confirmDialog, toast } from '@/utils/feedback'
import { useAddressStore } from '@/store/address'
import { useSpecStore } from '@/store/spec'
import type { OrderStatus, UserInfo } from '@/types'

const router = useRouter()
const addressStore = useAddressStore()
const specStore = useSpecStore()
const userInfo = ref<UserInfo | null>(null)
const DEFAULT_AVATAR = '/static/modules/home/dog1.png'
const presetAvatars = [
  '/static/modules/home/dog1.png',
  '/static/avatars/cat-orange.svg',
  '/static/avatars/dog-corgi.svg',
  '/static/avatars/cat-ragdoll.svg',
  '/static/avatars/dog-shiba.svg'
]
const avatarLoadFailed = ref<boolean>(false)
const showEditPopup = ref<boolean>(false)
const savingProfile = ref<boolean>(false)
const uploadingAvatar = ref<boolean>(false)
const editForm = reactive({
  nickname: '',
  avatar: ''
})

const loadUser = () => {
  const stored = getStorage<UserInfo | string>('user', '')
  userInfo.value = stored && typeof stored === 'object' ? stored : null
  avatarLoadFailed.value = false
}

onMounted(loadUser)
onActivated(loadUser)

const nickName = computed(() => {
  return (
    userInfo.value?.username ||
    userInfo.value?.nickname ||
    '铲屎官一枚' + (userInfo.value?.user_id ?? '')
  )
})

const avatar = computed(() => {
  if (avatarLoadFailed.value) {
    return DEFAULT_AVATAR
  }
  return userInfo.value && userInfo.value.avatar ? userInfo.value.avatar : DEFAULT_AVATAR
})

const onAvatarError = () => {
  avatarLoadFailed.value = true
}

const openEditProfile = () => {
  if (!userInfo.value) {
    router.push('/login')
    return
  }
  editForm.nickname = userInfo.value.username || userInfo.value.nickname || ''
  editForm.avatar = userInfo.value.avatar || DEFAULT_AVATAR
  showEditPopup.value = true
}

const onAvatarOversize = () => {
  toast('头像图片不能超过 2MB')
}

const handleAvatarUpload = async (item: UploaderFileListItem | UploaderFileListItem[]) => {
  const fileItem = Array.isArray(item) ? item[0] : item
  const dataUrl = typeof fileItem?.content === 'string' ? fileItem.content : ''
  if (!dataUrl) {
    toast('读取图片失败，请重试')
    return
  }
  uploadingAvatar.value = true
  try {
    const res = await post<{ url: string }>('/auth/avatar', { dataUrl })
    if (res?.url) {
      editForm.avatar = res.url
      toast('头像已上传')
    }
  } catch {
    // 错误已由 http 拦截器统一提示
  } finally {
    uploadingAvatar.value = false
  }
}

const saveProfile = async () => {
  const trimmedName = editForm.nickname.trim()
  const trimmedAvatar = editForm.avatar.trim()
  if (!trimmedName) {
    toast('昵称不能为空')
    return
  }
  if (!trimmedAvatar) {
    toast('请选择或上传头像')
    return
  }
  savingProfile.value = true
  try {
    const res = await put<{ user: UserInfo }>('/auth/profile', {
      nickname: trimmedName,
      avatar: trimmedAvatar
    })
    if (res?.user) {
      userInfo.value = res.user
      avatarLoadFailed.value = false
      setStorage('user', res.user)
    }
    showEditPopup.value = false
    toast('资料已更新')
  } catch {
    // 错误已由 http 拦截器统一提示
  } finally {
    savingProfile.value = false
  }
}

const handleLogin = () => {
  router.push('/login')
}

// 设置/修改登录密码弹窗状态与提交逻辑
const showPasswordPopup = ref<boolean>(false)
const savingPassword = ref<boolean>(false)
const showOldPassword = ref<boolean>(false)
const showNewPassword = ref<boolean>(false)
const showConfirmPassword = ref<boolean>(false)
const passwordForm = reactive({
  oldPassword: '',
  password: '',
  confirmPassword: ''
})

const openPasswordPopup = () => {
  if (!userInfo.value) {
    router.push('/login')
    return
  }
  passwordForm.oldPassword = ''
  passwordForm.password = ''
  passwordForm.confirmPassword = ''
  showOldPassword.value = false
  showNewPassword.value = false
  showConfirmPassword.value = false
  showPasswordPopup.value = true
}

const savePassword = async () => {
  const needOld = Boolean(userInfo.value?.hasPassword)
  const oldPwd = passwordForm.oldPassword
  const pwd = passwordForm.password
  const confirmPwd = passwordForm.confirmPassword

  if (needOld && (oldPwd.length < 6 || oldPwd.length > 20)) {
    toast('请输入正确的原密码')
    return
  }
  if (pwd.length < 6 || pwd.length > 20) {
    toast('新密码长度需为 6-20 位')
    return
  }
  if (pwd !== confirmPwd) {
    toast('两次输入的密码不一致')
    return
  }
  savingPassword.value = true
  try {
    await put('/auth/password', {
      ...(needOld ? { oldPassword: oldPwd } : {}),
      password: pwd,
      confirmPassword: confirmPwd
    })
    if (userInfo.value) {
      userInfo.value = { ...userInfo.value, hasPassword: true }
      setStorage('user', userInfo.value)
    }
    showPasswordPopup.value = false
    passwordForm.oldPassword = ''
    passwordForm.password = ''
    passwordForm.confirmPassword = ''
    toast(needOld ? '密码修改成功' : '密码设置成功，下次可使用密码登录')
  } catch {
    // 错误已由 http 拦截器统一提示
  } finally {
    savingPassword.value = false
  }
}

const handleLogout = async () => {
  const confirmed = await confirmDialog('确认退出', '确定要退出登录吗?')
  if (!confirmed) return

  const refreshToken = getStorage<string>('refreshToken', '')
  try {
    if (refreshToken) {
      await post('/auth/logout', { refreshToken })
    }
  } catch {
    // 即使网络异常也继续清理本地会话状态
  } finally {
    removeStorage('accessToken')
    removeStorage('refreshToken')
    removeStorage('user')
    addressStore.clearSelectedAddress()
    specStore.setSpec('')
    specStore.setSpecIds([])
    specStore.setCount(1)
    specStore.setTotal(0)
    userInfo.value = null
    toast('退出成功')
  }
}

const requireLoginThen = (path: string, query?: Record<string, string>) => {
  const accessToken = getStorage<string>('accessToken', '')
  if (!accessToken) {
    router.push('/login')
    return
  }
  router.push({ path, query })
}

const goAddress = () => {
  requireLoginThen('/address')
}

const goOrders = (status?: OrderStatus) => {
  requireLoginThen('/orders', status ? { status } : undefined)
}
</script>

<style lang="scss" scoped>
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1px solid #f5f5f5;
  cursor: pointer;
  span {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
  }
  .more {
    font-size: 24rpx;
    color: #999;
  }
}
.page {
  box-sizing: border-box;
  min-height: calc(100vh - 50px);
  background-color: #f5f5f5;
  padding-bottom: 30rpx;
  .user-info {
    display: flex;
    background: linear-gradient(180deg, #ffce2c 0%, #ffe066 100%);
    align-items: center;
    padding: 44rpx 30rpx 48rpx;
    margin-bottom: 20rpx;
    .avatar-placeholder {
      width: 120rpx;
      height: 120rpx;
      border-radius: 50%;
      margin-right: 30rpx;
      box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.12);
      flex-shrink: 0;
      cursor: pointer;
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
        border: 4rpx solid #fff;
        box-sizing: border-box;
        display: block;
      }
    }
    .user-detail {
      flex: 1;
      min-width: 0;
      .username {
        font-size: 36rpx;
        font-weight: bold;
        color: #222;
        display: block;
        margin-bottom: 8rpx;
      }
      .user-phone {
        font-size: 24rpx;
        color: #555;
        display: block;
      }
      .user-level {
        background-color: rgba(255, 255, 255, 0.9);
        padding: 8rpx 22rpx;
        border-radius: 24rpx;
        font-size: 24rpx;
        color: #222;
        font-weight: 500;
        display: inline-block;
        margin-top: 8rpx;
        cursor: pointer;
      }
    }
    .edit-profile-btn {
      display: inline-flex;
      align-items: center;
      gap: 6rpx;
      padding: 10rpx 20rpx;
      border-radius: 999px;
      background-color: rgba(255, 255, 255, 0.88);
      color: #222;
      font-size: 24rpx;
      font-weight: 500;
      flex-shrink: 0;
      cursor: pointer;
    }
  }
  .order-section {
    background-color: #fff;
    margin: 0 20rpx 20rpx;
    border-radius: 16rpx;
    overflow: hidden;
    .order-types {
      display: flex;
      padding: 30rpx 0;
      .order-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        cursor: pointer;
        img {
          width: 60rpx;
          height: 60rpx;
          object-fit: cover;
        }
        span {
          font-size: 24rpx;
          color: #666;
          margin-top: 10rpx;
        }
      }
    }
  }
  :deep(.van-cell-group) {
    margin: 0 20rpx;
    border-radius: 16rpx;
    overflow: hidden;
  }

  .profile-popup-wrapper {
    :deep(.van-popup--bottom) {
      max-width: 750px;
      left: 0;
      right: 0;
      margin: 0 auto;
    }
  }

  .profile-popup {
    padding: 30rpx 28rpx 40rpx;
    background-color: #fff;

    .popup-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24rpx;

      .popup-title {
        font-size: 32rpx;
        font-weight: 600;
        color: #222;
      }
    }

    .avatar-preview-box {
      display: flex;
      justify-content: center;
      margin-bottom: 28rpx;

      img {
        width: 132rpx;
        height: 132rpx;
        border-radius: 50%;
        object-fit: cover;
        border: 4rpx solid #ffce2c;
        box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.08);
      }
    }

    .form-item {
      margin-bottom: 26rpx;

      .form-label {
        font-size: 24rpx;
        color: #666;
        margin-bottom: 14rpx;
      }

      .avatar-options {
        display: flex;
        align-items: center;
        gap: 18rpx;
        flex-wrap: wrap;

        .avatar-option {
          width: 92rpx;
          height: 92rpx;
          border-radius: 50%;
          padding: 4rpx;
          border: 4rpx solid transparent;
          box-sizing: border-box;
          cursor: pointer;

          &.active {
            border-color: #ffce2c;
          }

          img {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            object-fit: cover;
            display: block;
          }
        }

        .upload-avatar-btn {
          width: 88rpx;
          height: 88rpx;
          border-radius: 50%;
          border: 2rpx dashed #ccc;
          background-color: #fafafa;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #666;
          font-size: 18rpx;
          gap: 2rpx;
          cursor: pointer;
        }
      }

      .profile-field {
        background-color: #f7f8fa;
        border-radius: 12rpx;
      }
    }

    .save-btn {
      margin-top: 12rpx;
      color: #222 !important;
      font-weight: 600;
    }
  }
}
</style>
