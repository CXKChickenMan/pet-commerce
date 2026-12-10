# pet-commerce（宠物服务与电商 H5 全栈平台）

宠物本地服务与电商全栈项目仓库，采用前后端分离架构：

```text
pet-commerce/
├── client/          # Vue 3 + TypeScript + Vite + Pinia + Vue Router + Vant 4 移动端 H5
├── server/          # Node.js + Express 5 + MySQL + Redis 后端服务
└── openapi.json     # OpenAPI 3.0 标准接口文档（可直接导入 Apifox / Postman / Swagger）
```

## 模块说明

- **前端应用（`client/`）**：移动端 H5 应用，涵盖多城市定位与高德地点联想、商家检索与距离/评分排序、商品分类与多规格 `BigInt` 精确算价、按行防抖购物车、收货地址管理、短信/密码认证、下单结算、微信 H5 支付跳转与待支付倒计时自动同步。详细说明请见 [client/README.md](./client/README.md)。
- **后端服务（`server/`）**：提供完整 RESTful API，涵盖 JWT 双 Token 鉴权与 Redis 吊销、`scrypt` 密码加盐哈希、短信冷却锁与 IP 限流防刷、高德地图代理与坐标转换、MySQL 地理函数距离排序、服务端 `BigInt` 核价、事务防超卖下单、微信 H5 支付 v3 验签解密、超时自动关单定时任务与 Redis 旁路缓存降级。详细说明请见 [server/README.md](./server/README.md)。
- **接口文档（`openapi.json`）**：覆盖 8 大业务模块的全部接口，可直接导入 Apifox / Postman / Swagger Editor 查看与调试。

## 快速联调启动

1. **启动后端**（默认端口 `3000`）：
   ```bash
   cd server
   cp .env.example .env.development   # 按需填写 MySQL / Redis / 密钥配置
   npm install
   npm run dev
   ```
   > 首次启动前请先按 [server/README.md](./server/README.md) 导入 `server/sql/schema.sql`（及可选演示数据 `seed.sql`）。

2. **启动前端**（默认端口 `5173`，Vite 自动将 `/api` 和 `/images` 代理至 `http://127.0.0.1:3000`）：
   ```bash
   cd client
   cp .env.example .env.development
   npm install
   npm run dev
   ```
