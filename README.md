# pet-commerce（宠物服务与电商全栈平台）

宠物服务与电商平台全栈项目仓库，采用前后端分离架构：

```text
pet-commerce/
└── server/          # Node.js + Express 5 + MySQL + Redis 后端服务
```

## 模块说明

- **后端服务（`server/`）**：已完成核心业务开发，包含首页展示与多城市 LBS 距离排序（高德地图代理）、商品分类/搜索与多规格 `BigInt` 精确算价、购物车、收货地址、短信/密码认证与个人资料头像上传（JWT 双 Token + `scrypt` 密码加盐哈希 + Redis 防刷限流）、事务防超卖下单、微信 H5 支付 v3 验签解密、超时自动关单定时任务与热点数据 Redis 旁路缓存。详细文档与启动方式请见 [server/README.md](./server/README.md)。
- **前端应用**：持续完善中，后续将统一归档于本仓库根目录。
