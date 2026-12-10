module.exports = {
  plugins: {
    // 仅将原 uni-app 遗留的 rpx 单位按 750 设计稿转为 vw，不触碰 Vant 自带的 px 样式
    'postcss-px-to-viewport-8-plugin': {
      unitToConvert: 'rpx',
      viewportWidth: 750,
      unitPrecision: 4,
      propList: ['*'],
      viewportUnit: 'vw',
      fontViewportUnit: 'vw',
      selectorBlackList: [],
      minPixelValue: 1,
      mediaQuery: false,
      replace: true
    }
  }
}
