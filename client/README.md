# pet-commerce-client（宠物服务与电商 H5 前端应用）

基于 **Vue 3 + TypeScript + Vite 6 + Pinia + Vue Router 4 + Vant 4** 构建的移动端 H5 前端应用，完整对接 `server/` 后端服务，覆盖多城市宠物服务检索、多规格商品选购、购物车、收货地址、短信/密码认证、个人资料与头像上传、订单结算及微信 H5 支付流程。

---

## 技术栈

| 类别 | 技术选型 |
| :--- | :--- |
| 核心框架 | Vue 3（`<script setup lang="ts">`）、TypeScript 5 |
| 构建与适配 | Vite 6、SCSS（全局自动注入变量）、`postcss-px-to-viewport-8-plugin`（750 设计稿 `rpx -> vw` 自动转换） |
| 路由与状态 | Vue Router 4（前置鉴权守卫 + Tab `keep-alive` 缓存）、Pinia |
| UI 与工具 | Vant 4（`unplugin-vue-components` 按需自动引入）、Axios、Day.js |

---

## 核心工程与交互特性

- **统一 Axios 请求层与并发 401 无感刷新**：
  - 请求拦截器自动携带 `Authorization: Bearer <accessToken>`；响应拦截器统一解包 `{ code, success, message, data }` 并兼容独立域名部署下的相对图片路径补全。
  - 遇到 401 时通过 `isRefreshing` 刷新锁与 `pendingQueue` 等待队列，将并发过期请求合并为单次裸 Axios `/auth/refresh` 刷新；刷新返回后核对发起时的 `refreshToken` 与当前本地会话是否一致，防止退出或切号后旧响应覆盖登录态，且单请求限制最多重试一次。
- **多城市定位与选址弹窗**：
  - `locationStore` 管理全局城市、经纬度与地点名并同步持久化至 `localStorage`，刷新不丢失；首页自动定位结合后端高德逆地理编码代理并带空城市兜底。
  - 封装 `CitySelectPopup`，支持本地城市中文/拼音实时过滤、全国 A-Z 索引及远程地点 300ms 防抖联想（带递增请求序号防止异步竞态覆盖）。
- **多规格 `BigInt` 精确算价与多模式弹窗**：
  - 封装 `ProductSpecPopup`，前后端统一采用整数 `BigInt` 算价消除浮点误差；前端仅作展示预览，加购与下单不传价格字段，全部由服务端核价。
  - 按触发入口区分“加购 / 立即购买 / 双按钮”三种交互模式，商品详情页选规格确定后直达结算页。
- **高频列表防竞态与购物车防抖同步**：
  - 首页、商家列表、精选商品及订单列表均引入递增请求序号（`ReqSeq`），快速切换筛选条件时自动丢弃过期响应。
  - 购物车修改数量采用**按行 400ms 防抖 + 请求序号防竞态 + 离开页面自动 flush**，结算前检查未落库同步状态并拦截跳转，兼顾连点手感与前后端数量一致性。
- **交易状态自动同步**：
  - 订单结算页通过 `addressStore` 托管临时选中收货地址，支持购物车（`cart`）与立即购买（`direct`）双模式，下单成功后 `router.replace` 防止回退重复提交。
  - 订单详情页提供待支付每秒倒计时，归零时一次性自动刷新最新状态，并监听浏览器 `visibilitychange` 在支付返回后自动同步订单结果。

---

## 目录结构

```text
client/
├── index.html                      # 应用 HTML 入口
├── vite.config.ts                  # Vite 插件、@ 别名、SCSS 全局变量、/api 与 /images 开发代理
├── postcss.config.cjs              # rpx -> vw 移动端视口适配配置
├── tsconfig.json                   # TypeScript 配置
├── .env.example                    # 环境变量配置模板
├── public/static/                  # 静态图标与默认头像资源
└── src/
    ├── main.ts                     # 应用入口（挂载 Pinia、Router 与全局样式）
    ├── App.vue                     # 根组件
    ├── layouts/
    │   └── TabLayout.vue           # 底部 4 Tab 布局与 keep-alive 页面缓存
    ├── router/
    │   └── index.ts                # 路由表、登录鉴权前置守卫与动态标题
    ├── store/
    │   ├── location.ts             # 全局城市与经纬度定位状态（带 localStorage 持久化）
    │   ├── spec.ts                 # 商品多规格选品状态
    │   └── address.ts              # 结算流程临时选中收货地址状态
    ├── components/
    │   ├── PageHeader.vue          # 统一二级页面导航栏（带历史栈回退兜底）
    │   ├── SearchBar.vue           # 受控搜索栏（自定义 v-model + 防失焦清空）
    │   ├── CitySelectPopup.vue     # 城市拼音搜索、A-Z 索引与防抖地点联想弹窗
    │   └── ProductSpecPopup.vue    # 多规格选择与 BigInt 精确算价弹窗
    ├── views/                      # 12 个业务页面（首页/精选/商家/详情/购物车/登录/我的/地址/订单）
    ├── utils/
    │   ├── http/                   # Axios 实例、双 Token 刷新锁队列与响应拦截器
    │   ├── getcode.ts              # 逆地理编码、地点联想与距离格式化
    │   ├── storage.ts              # localStorage 封装
    │   └── feedback.ts             # Vant Toast / Dialog 统一封装
    ├── constants/cities.ts         # 全国城市拼音与首字母分组常量
    ├── styles/                     # 全局样式与 SCSS 主题变量
    └── types/index.ts              # 全站前后端对接 TypeScript 类型定义
```

---

## 快速启动

### 1. 环境要求
- Node.js >= 20
- 需先启动 `../server` 后端服务（默认运行在 `http://127.0.0.1:3000`）

### 2. 配置环境变量
```bash
cp .env.example .env.development
```

### 3. 安装依赖并运行
```bash
npm install

# 本地开发启动（默认端口 5173，已配置 /api 与 /images 代理至后端 3000 端口）
npm run dev

# 类型检查并构建生产产物
npm run build

# 本地预览生产构建结果
npm run preview
```
