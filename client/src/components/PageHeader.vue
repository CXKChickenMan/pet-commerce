<template>
  <div class="page-header">
    <van-nav-bar
      :title="title"
      left-arrow
      fixed
      placeholder
      :border="false"
      @click-left="handleBack"
    />
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

defineProps<{
  title: string
}>()

const router = useRouter()

// 优先回退上一页，直接访问无历史记录时兜底跳转首页
function handleBack() {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/index')
  }
}
</script>

<style scoped lang="scss">
.page-header {
  /* 约束固定定位导航栏在 750px 容器内居中，统一主题黄导航风格 */
  :deep(.van-nav-bar) {
    background-color: $uni-color-primary;
  }

  :deep(.van-nav-bar__title),
  :deep(.van-nav-bar .van-icon) {
    color: #222;
    font-weight: 600;
  }

  :deep(.van-nav-bar--fixed) {
    max-width: 750px;
    left: 50%;
    transform: translateX(-50%);
  }
}
</style>
