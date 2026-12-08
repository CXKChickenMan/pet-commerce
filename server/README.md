# pet-commerce-server（宠物服务与电商平台后端服务）

基于 **Node.js + Express 5 + MySQL + Redis** 构建的宠物服务与电商平台 H5 后端 API，涵盖首页多城市 LBS 定位与距离排序、商品分类/搜索与多规格精确算价、购物车、收货地址、短信与密码认证、个人资料与头像上传、订单交易、微信 H5 支付 v3 及定时任务等核心业务模块。

---

## 技术栈

| 类别 | 技术选型 |
| :--- | :--- |
| 运行时与框架 | Node.js、Express 5 |
| 数据库与缓存 | MySQL（`mysql2/promise` 连接池 + 事务 + `ST_Distance_Sphere` 球面距离）、Redis（`ioredis`） |
| 认证与安全 | JWT 双 Token（Access + Refresh）、`crypto.scrypt` 密码加盐哈希、AES-256-CBC 手机号加密、HMAC-SHA256 指纹查重、`express-rate-limit` + `rate-limit-redis` IP 限流 |
| 参数校验与日志 | Joi、Winston（按日轮转文件日志）+ Morgan |
| 第三方服务与定时任务 | 微信支付 v3（H5 下单 + 签名校验 + AEAD_AES_256_GCM 解密）、阿里云短信 SDK、高德地图 Web 服务（逆地理编码 + POI 输入联想）、`node-cron` |

---

## 核心架构与工程特性

- **双 Token 鉴权与会话控制**：`accessToken`（15m 无状态鉴权）+ `refreshToken`（7d，基于 `jti` 存 Redis 支持刷新与即时退出吊销）；鉴权中间件严格校验 `type === 'access'`。
- **短信与密码双认证体系**：支持手机号短信快捷登录、短信验证码注册/设置密码、以及手机号 + 密码登录。登录密码使用 Node 原生 `crypto.scrypt` 随机加盐哈希与 `timingSafeEqual` 常量时间比对；手机号统一通过 `HMAC-SHA256(phone, PHONE_HASH_SECRET)` 指纹查重与登录定位，数据库 `users.phone` 使用 AES-256-CBC 加密存储。
- **安全头像上传**：支持 Base64 DataURL 上传头像，限制 2MB 以内并通过文件头魔数（Magic Bytes）识别真实图片格式（PNG/JPG/WEBP/GIF）防伪造，写入 `public/images/avatars/` 静态目录。
- **多城市 LBS 定位与距离排序**：代理高德逆地理编码（内置 WGS-84 → GCJ-02 坐标系转换）与 POI 地点联想；商家列表支持按城市前缀筛选、店名/服务词搜索及基于 MySQL `ST_Distance_Sphere` 的球面距离计算与排序。
- **短信双层防刷**：手机号维度基于 Redis 实现 60 秒原子冷却锁（`SET NX EX`）、每日 10 次上限、连续输错 5 次作废、校验通过后原子删除防并发复用；IP 维度接入 Redis 分布式限流中间件。
- **服务端 `BigInt` 精确算价与防超卖下单**：
  - `pricingService` 统一查库校验商品与多规格组合，使用 `BigInt` 整数算术消除二进制浮点舍入误差，杜绝前端篡改价格。
  - 下单接口支持购物车结算与立即购买双模式，在 MySQL 事务内按 `product_id ASC` 排序执行 `WHERE id = ? AND stock >= ?` 原子扣库存（防超卖与并发死锁），并校验购物车删除行数防止并发重复建单。
- **微信 H5 支付安全与幂等落库**：预支付仅接收 `order_no`，由后端核验订单归属、状态与过期时间（传入 RFC 3339 格式 `time_expire`）并返回 `h5_url`；回调先通过 `req.rawBody` 验签并调用原生 `crypto` 完成 GCM 认证解密，核对 `appid`/`mchid` 归属后通过 `WHERE order_no = ? AND status = 'PENDING'` 保证幂等。
- **超时订单自动关闭**：`node-cron` 每分钟扫描 `status = 'PENDING' AND expires_at <= NOW()` 订单，逐笔独立事务更新为 `CLOSED` 并恢复商品库存。
- **热点数据旁路缓存（Cache-Aside）**：商品分类与首页图片列表接入 Redis 10 分钟缓存，并具备 Redis 异常自动降级直查源数据的容错能力。
- **统一响应与全局错误处理**：全站统一 `{ code, success, message, data }` 响应结构与 `buildPagination` 分页格式，业务异常通过 `BizError` 交由全局中间件与 Winston 日志统一处理。

---

## 目录结构

```text
pet-commerce-server/
├── public/images/                 # 静态图片资源（/images 托管）
├── sql/
│   ├── schema.sql                 # 全库 12 张表建表结构
│   └── seed.sql                   # 本地演示数据（含 10 城 325 家商家，可选导入）
├── src/
│   ├── app.js                     # 应用入口、中间件与路由挂载
│   ├── config/
│   │   ├── db.js                  # MySQL 连接池与启动连通性检测
│   │   ├── redis.js               # Redis 客户端（ioredis）
│   │   └── wechatPay.js           # 微信支付 v3 SDK 实例
│   ├── controllers/               # 业务逻辑控制器（auth/home/select/service/cart/address/order/payment）
│   ├── jobs/
│   │   └── closeExpiredOrders.js  # 每分钟扫描超时未支付订单并恢复库存
│   ├── middleware/                # JWT 鉴权、Joi 校验、IP 限流、404 与全局错误处理
│   ├── routes/                    # RESTful 路由定义
│   ├── scripts/                   # 数据迁移与多城市商家种子生成脚本
│   ├── services/
│   │   ├── pricingService.js      # 服务端 BigInt 精确算价服务
│   │   └── wechatPayService.js    # 微信 H5 支付 v3 下单、验签与 GCM 解密
│   ├── utils/                     # 统一响应、BizError、日志、缓存、手机号加解密、密码哈希、坐标转换
│   └── validators/                # 各模块 Joi 请求参数校验规则
├── .env.example                   # 环境变量配置模板
└── package.json
```

---

## 快速启动

### 1. 环境要求
- Node.js >= 20
- MySQL >= 8.0
- Redis >= 6.0

### 2. 初始化数据库
导入建表文件（会自动创建 `merchant` 数据库及全部 12 张表；**注意：`schema.sql` 包含 `DROP TABLE IF EXISTS`，仅适用于新库初始化，已有数据的库请勿直接导入以免清空数据**）：
```bash
mysql -u root -p < sql/schema.sql

# 可选：导入演示数据（包含商品、分类、10 城商家、测试用户与示例地址）
mysql -u root -p < sql/seed.sql
```

### 3. 配置环境变量
复制模板文件并填入本地 MySQL、Redis、JWT、高德地图及第三方密钥配置：
```bash
cp .env.example .env.development
```

### 4. 安装依赖并启动
```bash
npm install

# 开发环境启动（默认端口 3000）
npm run dev

# 生产环境启动
npm start
```

> 本地开发调试鉴权接口时，导入 `sql/seed.sql` 后可调用 `POST /auth/test-login`（`{ "user_id": 1 }`）直接获取双 Token（该接口在 `NODE_ENV=production` 下自动禁用）。

---

## 核心 API 一览

| 模块 | 方法与路径 | 鉴权 | 说明 |
| :--- | :--- | :---: | :--- |
| **认证** | `POST /auth/sendSmsCode` | 否 | 发送短信验证码（60 秒冷却、日限 10 次、IP 限流） |
| | `POST /auth/verifySmsCode` | 否 | 短信验证码快捷登录（返回双 Token） |
| | `POST /auth/register` | 否 | 手机号 + 短信验证码注册或设置/重置密码（返回双 Token） |
| | `POST /auth/password-login` | 否 | 手机号 + 密码登录（返回双 Token） |
| | `POST /auth/refresh` | 否 | 使用 `refreshToken` 换取新的 `accessToken` |
| | `POST /auth/logout` | 否 | 吊销 Redis 中的 `refreshToken` |
| | `PUT /auth/profile` | 是 | 更新当前用户昵称与头像地址 |
| | `PUT /auth/password` | 是 | 已登录用户设置或修改登录密码（两次输入一致性校验） |
| | `POST /auth/avatar` | 是 | 上传用户头像（Base64 DataURL + Magic Bytes 校验） |
| **首页** | `GET /home/banner` | 否 | 获取首页轮播图（Redis 缓存） |
| | `GET /home/part` | 否 | 获取首页分区图（Redis 缓存） |
| | `GET /home/merchants` | 否 | 商家列表（城市筛选、关键词/服务搜索、坐标距离计算、评分/距离排序、分页） |
| | `GET /home/cities` | 否 | 获取已开通服务城市及商家数量 |
| | `GET /home/regeo` | 否 | 高德逆地理编码代理（WGS-84 转 GCJ-02 并解析城市） |
| | `GET /home/tips` | 否 | 高德地点输入关键词联想代理 |
| **商品** | `GET /select/category` | 否 | 商品分类列表（Redis 缓存） |
| | `GET /select/products` | 否 | 按分类或关键词分页查询商品列表 |
| | `GET /select/detail` | 否 | 获取商品详情图 |
| **服务** | `GET /service/merchantService` | 否 | 获取商家服务项目列表 |
| **购物车** | `GET /cart` | 是 | 获取当前用户购物车列表 |
| | `GET /cart/spec` | 是 | 获取商品规格选项 |
| | `POST /cart` | 是 | 加入购物车（服务端算价 + 按 `spec_ids` 合并同款） |
| | `PUT /cart/:cart_id` | 是 | 修改购物车数量（`<= 0` 自动移除） |
| | `DELETE /cart/:cart_id` | 是 | 删除购物车商品 |
| **地址** | `GET /address` | 是 | 获取收货地址列表（默认地址优先） |
| | `POST /address` | 是 | 新增收货地址（事务切换默认地址） |
| | `PUT /address/:id` | 是 | 修改收货地址（事务切换默认地址） |
| | `DELETE /address/:id` | 是 | 删除收货地址 |
| **订单** | `POST /order` | 是 | 创建订单（支持购物车/立即购买，事务扣库存 + 防并发重复结算） |
| | `GET /order` | 是 | 我的订单列表（按状态筛选 + 分页 + 明细） |
| | `GET /order/:order_no` | 是 | 获取单笔订单详情 |
| | `PUT /order/:order_no/cancel` | 是 | 取消待支付订单并恢复库存 |
| **支付** | `POST /payment/create` | 是 | 发起微信 H5 预支付（返回 `h5_url`，传入订单 `time_expire`） |
| | `POST /payment/callback` | 签 | 微信支付 v3 异步回调（先验签 + GCM 解密 + 归属核对 + 幂等落库） |
