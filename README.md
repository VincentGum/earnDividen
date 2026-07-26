# 股息复利 (Dividend Compound)

一款帮助投资者追踪股息、分析分红复利效应的移动端应用。

## 功能特性

- 📊 **持仓管理** — 手动或通过交易记录自动创建持仓，支持股票/ETF/QDII-ETF/基金
- 💰 **交易记录** — 支持买入、卖出、现金分红、红利再投资四种交易类型
- 📈 **自动重算** — 交易记录驱动持仓数量和成本价自动更新，支持回滚
- 🎯 **指标计算** — 收益率、年化收益率、分红收益率、分红频率等关键指标
- 💼 **组合分析** — 总市值、总盈亏、组合收益率、分红贡献度等组合维度分析
- 📅 **收益日历** — 可视化展示分红日期和金额
- 🔍 **金融数据** — 股票/ETF搜索、实时行情、股票信息查询
- 📱 **多端支持** — 基于 uni-app 框架，支持 H5 和各类小程序平台

## 技术栈

### 前端
- **框架**: uni-app (Vue 3)
- **状态管理**: Pinia
- **样式**: SCSS
- **构建**: Vite

### 后端
- **运行时**: Node.js (TypeScript)
- **框架**: Express.js
- **数据库**: SQLite (node:sqlite)
- **验证**: Zod
- **ORM**: 原生 SQL

### 测试
- **前端**: Vitest
- **后端**: 自研测试脚本 (server/src/test.ts)

## 项目结构

```
dividend-compound/
├── src/                    # 前端源代码
│   ├── components/         # 公共组件
│   ├── models/             # 数据模型
│   ├── pages/              # 页面
│   │   ├── index/          # 持仓总览页
│   │   ├── holdings/       # 持仓列表
│   │   ├── holding-detail/ # 持仓详情
│   │   ├── holding-edit/   # 编辑持仓
│   │   ├── calendar/       # 收益日历
│   │   ├── add-transaction/# 添加交易
│   │   ├── mine/           # 我的
│   │   ├── settings/       # 设置
│   │   └── login/          # 登录
│   ├── services/           # 业务服务层
│   ├── stores/             # Pinia 状态仓库
│   ├── utils/              # 工具函数
│   ├── static/             # 静态资源
│   ├── App.vue             # 应用根组件
│   ├── main.ts             # 入口文件
│   └── pages.json          # 页面路由配置
├── server/                 # 后端服务
│   ├── src/
│   │   ├── routes/         # Express 路由
│   │   │   ├── holdings.ts      # 持仓 CRUD
│   │   │   ├── transactions.ts  # 交易 CRUD
│   │   │   ├── metrics.ts       # 指标计算
│   │   │   ├── quotes.ts        # 行情数据
│   │   │   ├── search.ts        # 搜索
│   │   │   └── auth.ts          # 认证
│   │   ├── services/       # 业务逻辑
│   │   │   ├── holding-recalc.ts # 持仓自动重算
│   │   │   ├── metrics.ts       # 金融指标计算
│   │   │   └── market-data.ts   # 市场数据服务
│   │   ├── db.ts           # 数据库初始化
│   │   ├── seed.ts         # 种子数据
│   │   ├── index.ts        # 服务入口
│   │   └── test.ts         # 测试脚本
│   └── data/               # SQLite 数据库文件
├── tests/                  # 前端单元测试
├── docs/                   # 文档
├── scripts/                # 辅助脚本
├── index.html              # H5 入口
├── package.json            # 前端依赖配置
├── tsconfig.json           # TypeScript 配置
└── vite.config.ts          # Vite 配置
```

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

```bash
# 安装前端依赖
npm install

# 安装后端依赖
cd server
npm install
cd ..

# 安装测试依赖
cd tests
npm install
cd ..
```

### 启动后端服务

```bash
cd server
npm run dev
# 服务器默认运行在 http://localhost:3001
```

### 启动前端开发

```bash
# H5 模式
npm run dev:h5

# 微信小程序模式
npm run dev:mp-weixin
```

### 运行测试

```bash
# 后端测试 (确保后端服务已启动)
cd server
npx tsx src/test.ts

# 前端测试
cd tests
npm run test
```

## API 接口

### 持仓 (Holdings)
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/holdings?userId=1` | 获取全部持仓 |
| GET | `/api/holdings/:id` | 获取单个持仓 |
| POST | `/api/holdings` | 创建持仓 |
| PUT | `/api/holdings/:id` | 更新持仓 |
| DELETE | `/api/holdings/:id` | 删除持仓 |
| GET | `/api/holdings/:id/metrics` | 获取持仓指标 |

### 交易 (Transactions)
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/transactions/holding/:holdingId` | 获取持仓的交易列表 |
| GET | `/api/transactions/dividends` | 获取分红交易列表 |
| POST | `/api/transactions` | 创建交易 |
| PUT | `/api/transactions/:id` | 更新交易 |
| DELETE | `/api/transactions/:id` | 删除交易 |

### 指标 (Metrics)
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/metrics/portfolio?userId=1` | 获取组合指标 |

### 行情与搜索
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/quotes/:code` | 获取实时行情 |
| GET | `/api/stock-info/:code` | 获取股票信息 |
| GET | `/api/search?q=keyword` | 搜索股票/ETF |

## 核心数据模型

### 持仓 (Holding)
```typescript
{
  id: number
  userId: number
  code: string           // 证券代码
  name: string           // 证券名称
  type: 'stock' | 'etf' | 'qdii_etf' | 'fund'
  quantity: number       // 当前持仓数量
  costPrice: number      // 平均成本价
  costNav?: number       // 成本净值 (QDII-ETF)
  costMethod: 'avg' | 'fifo'
  baselineQuantity: number    // 基准数量 (交易重算基准)
  baselineCostPrice: number   // 基准成本价
  sortOrder: number
}
```

### 交易 (Transaction)
```typescript
{
  id: number
  userId: number
  holdingId: number
  type: 'buy' | 'sell' | 'dividend' | 'dividend_reinvest'
  date: string
  quantity?: number
  price?: number
  fee?: number
  perShare?: number      // 分红每股金额
  total?: number         // 分红总金额
}
```

## 持仓自动重算机制

当用户创建持仓时，系统会记录初始数量为 `baselineQuantity`。

- **新增买入**: 持仓数量 = baseline + 交易累计买入数量 - 交易累计卖出数量
- **更新交易**: 自动重新计算持仓的数量和平均成本价
- **删除交易**: 自动回滚持仓至删除后的状态

这确保了持仓数据与交易记录始终保持一致，支持完整的撤销操作。

## 金融指标说明

| 指标 | 计算公式 |
|------|----------|
| 收益率 | (市值 - 总成本) / 总成本 × 100% |
| 分红收益率 | 累计分红 / 总成本 × 100% |
| 价差收益率 | 收益率 - 分红收益率 |
| 年化收益率 | (1 + 收益率)^(365/持有天数) - 1 |
| 年化分红率 | 分红收益率 × (365/持有天数) |
| 分红频率 | 分红次数 / (持有天数/365) |

## 目录组织

```
docs/               # 设计文档和规范
├── SPEC.md                   # 产品规格说明
├── 产品方案_v3.1_补丁.md      # 方案补丁说明
└── dividend-uiux.html        # UI/UX 设计稿

scripts/            # 辅助工具脚本
├── check.js                  # 健康检查脚本
├── gen-icons.js              # 图标生成脚本 (Node.js)
└── gen_icons.py              # 图标生成脚本 (Python)
```

## 开发指南

### 添加新的页面

1. 在 `src/pages/` 下创建页面目录和 `.vue` 文件
2. 在 `src/pages.json` 中注册页面路径
3. 在 `src/services/` 中添加对应的业务服务

### 添加新的 API

1. 在 `server/src/routes/` 下创建路由文件
2. 在 `server/src/index.ts` 中注册路由
3. 可选：在 `server/src/services/` 中添加业务逻辑

### 添加测试用例

后端测试位于 `server/src/test.ts`，使用纯 Node.js HTTP 请求进行测试。添加新的测试用例：

```typescript
await test('测试用例名称', async () => {
  const res = await request('GET', '/api/endpoint')
  assertEq(res.status, 200)
  // ... 更多断言
})
```

## 许可证

本项目仅供学习和研究使用。