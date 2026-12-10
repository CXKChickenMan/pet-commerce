<template>
  <div class="search-bar" :class="{ bordered }">
    <van-icon name="search" size="16" color="#999" class="search-icon" />
    <input
      class="search-input"
      type="text"
      autocomplete="off"
      :value="modelValue"
      :placeholder="placeholder || '请输入搜索关键词'"
      @input="onInput"
      @focus="emit('focus')"
      @blur="emit('blur')"
      @keyup.enter="emit('search')"
    />
    <van-icon
      v-if="modelValue"
      name="clear"
      size="16"
      color="#c8c9cc"
      class="clear-icon"
      @mousedown.prevent
      @click="onClear"
    />
    <button
      type="button"
      class="search-btn"
      @mousedown.prevent
      @click="emit('search')"
    >
      搜索
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: string
  placeholder?: string
  bordered?: boolean
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'search'): void
  (e: 'clear'): void
  (e: 'focus'): void
  (e: 'blur'): void
}>()

const onInput = (e: Event) => {
  const target = e.target as HTMLInputElement
  emit('update:modelValue', target.value)
}

const onClear = () => {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<style scoped lang="scss">
.search-bar {
  display: flex;
  align-items: center;
  width: 100%;
  height: 72rpx;
  padding: 6rpx 6rpx 6rpx 22rpx;
  box-sizing: border-box;
  background-color: #fff;
  border-radius: 999px;

  &.bordered {
    border: 2rpx solid $uni-color-primary;
  }

  .search-icon {
    flex-shrink: 0;
    margin-right: 12rpx;
  }

  .search-input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 26rpx;
    color: #222;

    &::placeholder {
      color: #999;
    }
  }

  .clear-icon {
    flex-shrink: 0;
    padding: 0 10rpx;
    cursor: pointer;
  }

  .search-btn {
    flex-shrink: 0;
    height: 60rpx;
    padding: 0 28rpx;
    margin-left: 6rpx;
    border: none;
    border-radius: 999px;
    background-color: $uni-color-primary;
    color: #222;
    font-size: 26rpx;
    font-weight: 600;
    line-height: 60rpx;
    cursor: pointer;

    &:active {
      opacity: 0.85;
    }
  }
}
</style>
