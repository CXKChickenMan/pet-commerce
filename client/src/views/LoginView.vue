<template>
  <div class="login-container">
    <PageHeader title="登录" />
    <!-- 顶部背景 -->
    <div class="login-header">
      <div class="header-content">
        <img class="logo" src="/static/logo.png" alt="Logo" />
        <span class="app-name">溜溜爪宠物服务</span>
        <span class="app-slogan">让爱宠生活更美好</span>
      </div>
    </div>

    <!-- 登录表单 -->
    <div class="login-form">
      <div class="login-content">
        <div class="phone-login">
          <span class="login-title">{{ modeTitle }}</span>
          <span class="login-desc">{{ modeDesc }}</span>

          <div class="input-group">
            <!-- 手机号输入框（三种模式共用） -->
            <div class="input-item">
              <van-field
                v-model="phone"
                left-icon="phone-o"
                type="tel"
                maxlength="11"
                placeholder="请输入手机号"
                :border="false"
              />
            </div>

            <!-- 短信验证码输入框（验证码登录 & 忘记密码重置模式显示） -->
            <div v-if="mode === 'sms' || mode === 'reset'" class="input-item">
              <van-field
                v-model="code"
                left-icon="shield-o"
                type="digit"
                maxlength="6"
                placeholder="请输入 6 位验证码"
                :border="false"
              />
              <div class="code-btn" @click="getCode">
                {{ isCounting ? countDown + 's后重新获取' : '获取验证码' }}
              </div>
            </div>

            <!-- 密码输入框（密码登录 & 忘记密码重置模式显示） -->
            <div v-if="mode === 'password' || mode === 'reset'" class="input-item">
              <van-field
                v-model="password"
                left-icon="lock"
                :type="showPassword ? 'text' : 'password'"
                maxlength="20"
                :right-icon="showPassword ? 'eye-o' : 'closed-eye'"
                :placeholder="mode === 'reset' ? '请设置 6-20 位新密码' : '请输入登录密码'"
                :border="false"
                @click-right-icon="showPassword = !showPassword"
              />
            </div>

            <van-button
              type="primary"
              block
              color="#ffce2c"
              class="submit-btn"
              :loading="submitting"
              @click="handleSubmit"
            >
              {{ mode === 'reset' ? '重置密码并登录' : '登录' }}
            </van-button>

            <!-- 底部低干扰文字链接 -->
            <div v-if="mode === 'sms'" class="mode-links center">
              <span class="link-text" @click="switchMode('password')">使用密码登录</span>
            </div>
            <div v-else-if="mode === 'password'" class="mode-links space-between">
              <span class="link-text" @click="switchMode('sms')">使用验证码登录</span>
              <span class="link-text" @click="switchMode('reset')">忘记密码？</span>
            </div>
            <div v-else class="mode-links center">
              <span class="link-text" @click="switchMode('password')">返回密码登录</span>
            </div>

            <van-button
              v-if="isDev"
              plain
              block
              color="#ffce2c"
              class="test-login-btn"
              @click="handleTestLogin"
            >
              开发环境一键测试登录（测试账号 #1）
            </van-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import { useRouter } from 'vue-router'
import { post } from '@/utils/http'
import { setStorage } from '@/utils/storage'
import { toast } from '@/utils/feedback'
import type { LoginResult } from '@/types'

type LoginMode = 'sms' | 'password' | 'reset'

const router = useRouter()
const isDev = import.meta.env.DEV
let isUnmounted = false
let redirectTimer: ReturnType<typeof setTimeout> | null = null

// 当前模式：默认 sms（验证码快捷登录），可切至 password（密码登录）或 reset（忘记密码短信重置）
const mode = ref<LoginMode>('sms')
const phone = ref<string>('')
const code = ref<string>('')
const password = ref<string>('')
const showPassword = ref<boolean>(false)
const submitting = ref<boolean>(false)

const modeTitle = computed(() => {
  if (mode.value === 'sms') return '验证码登录'
  if (mode.value === 'password') return '密码登录'
  return '重置登录密码'
})

const modeDesc = computed(() => {
  if (mode.value === 'sms') return '未注册手机号验证后自动创建账号'
  if (mode.value === 'password') return '请输入手机号和已设置的登录密码'
  return '通过短信验证码重置 6-20 位新密码'
})

const switchMode = (nextMode: LoginMode) => {
  mode.value = nextMode
}

// 保存双 Token 与用户信息并返回上一页（若页面已离开则放弃写入，防止迟到响应污染登录态）
const saveLoginSession = (data: LoginResult, message = '登录成功') => {
  if (isUnmounted) return
  setStorage('accessToken', data.accessToken)
  setStorage('refreshToken', data.refreshToken)
  setStorage('user', data.user)
  toast(message)
  redirectTimer = setTimeout(() => {
    if (isUnmounted) return
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/me')
    }
  }, 400)
}

// 倒计时相关
const countDown = ref<number>(60)
const isCounting = ref<boolean>(false)
const sendingCode = ref<boolean>(false)
let timer: ReturnType<typeof setInterval> | null = null

const startCountDown = () => {
  if (timer) clearInterval(timer)
  isCounting.value = true
  countDown.value = 60
  timer = setInterval(() => {
    countDown.value--
    if (countDown.value <= 0) {
      if (timer) clearInterval(timer)
      isCounting.value = false
    }
  }, 1000)
}

const getCode = async () => {
  if (isCounting.value || sendingCode.value) return
  const phoneReg = /^1[3-9]\d{9}$/
  if (!phoneReg.test(phone.value.trim())) {
    toast('请输入正确的手机号')
    return
  }
  sendingCode.value = true
  try {
    await post('/auth/sendSmsCode', { phone: phone.value.trim() })
    if (isUnmounted) return
    toast('验证码已发送')
    startCountDown()
  } catch {
    // 失败时不启动倒计时，具体原因已由请求拦截器提示
  } finally {
    sendingCode.value = false
  }
}

// 根据当前模式提交：验证码登录 / 密码登录 / 短信重置密码
const handleSubmit = async () => {
  if (submitting.value) return
  const phoneStr = phone.value.trim()
  const codeStr = code.value.trim()
  const pwdStr = password.value

  if (!/^1[3-9]\d{9}$/.test(phoneStr)) {
    toast('请输入正确的手机号')
    return
  }

  submitting.value = true
  try {
    if (mode.value === 'sms') {
      if (!/^\d{6}$/.test(codeStr)) {
        toast('请输入 6 位验证码')
        return
      }
      const data = await post<LoginResult>('/auth/verifySmsCode', {
        phone: phoneStr,
        code: codeStr
      })
      saveLoginSession(data, '登录成功')
    } else if (mode.value === 'password') {
      if (pwdStr.length < 6 || pwdStr.length > 20) {
        toast('请输入 6-20 位密码')
        return
      }
      const data = await post<LoginResult>('/auth/password-login', {
        phone: phoneStr,
        password: pwdStr
      })
      saveLoginSession(data, '登录成功')
    } else {
      if (!/^\d{6}$/.test(codeStr)) {
        toast('请输入 6 位验证码')
        return
      }
      if (pwdStr.length < 6 || pwdStr.length > 20) {
        toast('请设置 6-20 位新密码')
        return
      }
      const data = await post<LoginResult>('/auth/register', {
        phone: phoneStr,
        code: codeStr,
        password: pwdStr
      })
      saveLoginSession(data, '密码已重置并登录')
    }
  } catch {
    // 错误已由请求拦截器提示
  } finally {
    submitting.value = false
  }
}

// 开发环境一键测试登录（调用 POST /auth/test-login 获取真实双 Token）
const handleTestLogin = async () => {
  try {
    const data = await post<LoginResult>('/auth/test-login', { user_id: 1 })
    saveLoginSession(data)
  } catch {
    console.log('测试登录失败')
  }
}

onBeforeUnmount(() => {
  isUnmounted = true
  if (timer) clearInterval(timer)
  if (redirectTimer) clearTimeout(redirectTimer)
})
</script>

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #ffce2c 0%, #ffb347 100%);
  display: flex;
  flex-direction: column;
  .login-header {
    height: 460rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    .header-content {
      text-align: center;
      .logo {
        width: 120rpx;
        height: 120rpx;
        object-fit: cover;
        margin-bottom: 20rpx;
      }
      .app-name {
        display: block;
        font-size: 48rpx;
        font-weight: bold;
        color: #fff;
        margin-bottom: 10rpx;
      }
      .app-slogan {
        font-size: 28rpx;
        color: rgba(255, 255, 255, 0.8);
      }
    }
  }
  .login-form {
    flex: 1;
    background-color: #fff;
    border-radius: 40rpx 40rpx 0 0;
    padding: 60rpx 40rpx;
    margin-top: -40rpx;
    .login-content {
      .login-title {
        font-size: 38rpx;
        font-weight: bold;
        color: #333;
        text-align: center;
        display: block;
        margin-bottom: 16rpx;
      }
      .login-desc {
        font-size: 26rpx;
        color: #999;
        text-align: center;
        display: block;
        margin-bottom: 52rpx;
      }
      .input-group {
        margin-bottom: 60rpx;
        .input-item {
          background-color: #f8f8f8;
          border-radius: 16rpx;
          padding: 12rpx 20rpx;
          margin-bottom: 30rpx;
          display: flex;
          align-items: center;
          :deep(.van-cell) {
            background: transparent;
            padding: 10rpx 0;
          }
          .code-btn {
            flex-shrink: 0;
            padding: 10rpx 20rpx;
            background-color: #ffce2c;
            color: #fff;
            border-radius: 8rpx;
            font-size: 24rpx;
            cursor: pointer;
          }
        }
        .submit-btn {
          height: 88rpx;
          font-size: 32rpx;
        }
        .mode-links {
          display: flex;
          align-items: center;
          margin-top: 28rpx;
          padding: 0 8rpx;
          &.space-between {
            justify-content: space-between;
          }
          &.center {
            justify-content: center;
          }
          .link-text {
            font-size: 26rpx;
            color: #666;
            cursor: pointer;
          }
        }
        .test-login-btn {
          height: 84rpx;
          font-size: 28rpx;
          margin-top: 40rpx;
        }
      }
    }
  }
}
</style>
