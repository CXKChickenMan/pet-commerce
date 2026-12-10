<template>
  <div class="tab-layout">
    <div class="tab-content">
      <router-view v-slot="{ Component }">
        <keep-alive>
          <component :is="Component" />
        </keep-alive>
      </router-view>
    </div>

    <van-tabbar route fixed placeholder active-color="#ffce2c" inactive-color="#999999">
      <van-tabbar-item replace to="/index">
        <span>首页</span>
        <template #icon="{ active }">
          <img
            :src="active ? '/static/common/images/home-active.png' : '/static/common/images/home.png'"
            alt="首页"
          />
        </template>
      </van-tabbar-item>
      <van-tabbar-item replace to="/selected">
        <span>精选</span>
        <template #icon="{ active }">
          <img
            :src="active ? '/static/common/images/sel-active.png' : '/static/common/images/sel.png'"
            alt="精选"
          />
        </template>
      </van-tabbar-item>
      <van-tabbar-item replace to="/cart">
        <span>购物车</span>
        <template #icon="{ active }">
          <van-icon :name="active ? 'shopping-cart' : 'shopping-cart-o'" size="22" />
        </template>
      </van-tabbar-item>
      <van-tabbar-item replace to="/me">
        <span>我的</span>
        <template #icon="{ active }">
          <img
            :src="active ? '/static/common/images/me-active.png' : '/static/common/images/me.png'"
            alt="我的"
          />
        </template>
      </van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped lang="scss">
.tab-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;

  /* 约束固定定位的底部栏在 750px 容器内居中，避免宽屏下贴满视口边缘 */
  :deep(.van-tabbar--fixed) {
    max-width: 750px;
    left: 50%;
    transform: translateX(-50%);
  }
}
</style>
