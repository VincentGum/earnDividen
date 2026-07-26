# 股息复利后端架构文档

> 版本: v1.0 | 更新: 2026-07-26

## 一、技术栈与运行环境

| 项目 | 说明 |
|------|------|
| **运行时** | Node.js ≥ 18 (利用 `node:sqlite` 内置模块) |
| **语言** | TypeScript 5.6 |
| **框架** | Express.js 4.21 |
| **数据库** | SQLite (通过 `node:sqlite` 的 `DatabaseSync` 同步 API) |
| **数据校验** | Zod 3.23 |
| **跨域** | cors 2.8 |
| **开发工具** | tsx (TypeScript 执行器) |
| **端口** | 默认 3001，可通过 `PORT` 环境变量覆盖 |

### 外部数据接口

| 接口 | 用途 | 数据源 |
|------|------|--------|
| 实时行情 | 获取股票/ETF 实时价格 | 新浪财经 `hq.sinajs.cn` |
| 股票搜索 | 按代码/名称搜索证券 | 新浪财经 `suggest3.sinajs.cn` |
| 基金净值 | 获取基金单位净值 | 东方财富 `fundgz.1234567.com.cn` |

---

## 二、模块架构

```
server/src/
├── index.ts                    # 应用入口: Express 服务器、路由注册、种子数据
├── db.ts                       # 数据库层: SQLite 连接、表结构定义
├── seed.ts                     # 种子数据: 首次启动时填充演示数据
├── test.ts                     # 测试脚本: 全流程 API 测试
│
├── routes/                     # 路由层 (HTTP Handler)
│   ├── auth.ts                 #   认证路由 (Mock 微信登录)
│   ├── holdings.ts             #   持仓 CRUD + 指标子路由
│   ├── transactions.ts         #   交易 CRUD (驱动持仓重算)
│   ├── metrics.ts              #   指标查询 (持仓维度 + 组合维度)
│   ├── quotes.ts               #   行情查询 (本地缓存 + 实时刷新)
│   └── search.ts               #   搜索 + 股票信息 + 基金净值
│
└── services/                   # 业务逻辑层
    ├── holding-recalc.ts       #   持仓自动重算 (交易驱动)
    ├── metrics.ts              #   金融指标计算 (收益率/年化/风险等)
    └── market-data.ts          #   市场数据服务 (行情/搜索/基金净值)
```

### 分层职责

| 层级 | 文件 | 职责 |
|------|------|------|
| **入口** | `index.ts` | 创建 Express 应用、注册中间件、挂载路由、启动监听 |
| **路由** | `routes/*.ts` | 接收 HTTP 请求、参数校验、调用 Service、返回响应 |
| **服务** | `services/*.ts` | 核心业务逻辑：金融计算、数据重算、外部 API 调用 |
| **数据** | `db.ts` | 数据库连接、表结构定义（建表时自动执行 `CREATE TABLE IF NOT EXISTS`） |
| **种子** | `seed.ts` | 首次启动时填充演示数据（10 只持仓 + 17 笔交易 + 10 条行情） |

---

## 三、核心 API 接口

### 3.1 认证

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/api/auth/login` | Mock 微信登录 | `{ code: string }` | `{ id, nickname, avatarUrl, wxOpenid }` |

逻辑：使用固定 `mock_openid_1` 查找用户，存在则直接返回，不存在则创建新用户。

---

### 3.2 持仓管理 (Holdings)

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/holdings?userId=1` | 获取用户全部持仓 | — | `Holding[]` |
| GET | `/api/holdings/:id` | 获取单个持仓 | — | `Holding` |
| POST | `/api/holdings` | 创建持仓 | `HoldingCreateSchema` | `Holding` (201) |
| PUT | `/api/holdings/:id` | 更新持仓 | 部分字段 | `Holding` |
| DELETE | `/api/holdings/:id` | 删除持仓 (同时删除关联交易) | — | `{ success: true }` |
| GET | `/api/holdings/:id/metrics` | 获取持仓指标 | — | `HoldingMetrics` |

**创建持仓校验规则** (Zod Schema):
```
userId:     number (必填)
code:       string (必填)
name:       string (必填)
type:       'stock' | 'etf' | 'qdii_etf' | 'fund' (必填)
quantity:   positive number (必填，>0)
costPrice:  positive number (必填，>0)
costNav:    positive number | null (可选)
costMethod: 'avg' | 'fifo' (默认 'avg')
sortOrder:  number (默认 0)
```

**持仓数据模型**:
```typescript
{
  id: number
  userId: number
  code: string                    // 证券代码，如 '601398'
  name: string                    // 证券名称
  type: 'stock' | 'etf' | 'qdii_etf' | 'fund'
  quantity: number                // 当前持仓数量 (由重算逻辑自动维护)
  costPrice: number               // 平均成本价 (由重算逻辑自动维护)
  costNav?: number                // 成本净值 (QDII-ETF)
  costMethod: 'avg' | 'fifo'
  sortOrder: number
  baselineQuantity: number       // 初始基准数量 (创建时锁定，重算的起点)
  baselineCostPrice: number      // 初始基准成本价
  createdAt: string
}
```

---

### 3.3 交易管理 (Transactions)

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/transactions/holding/:holdingId` | 获取持仓的全部交易 | — | `Transaction[]` |
| GET | `/api/transactions/dividends?startDate=&endDate=` | 获取分红交易列表 (支持日期筛选) | — | `Transaction[]` |
| POST | `/api/transactions` | 创建交易 | `TransactionCreateBody` | `Transaction` (201) |
| PUT | `/api/transactions/:id` | 更新交易 | 部分字段 | `Transaction` |
| DELETE | `/api/transactions/:id` | 删除交易 | — | `{ success: true }` |

**交易类型**:
| 类型 | 说明 | 影响持仓 |
|------|------|----------|
| `buy` | 买入 | 增加数量、增加成本 |
| `sell` | 卖出 | 减少数量 |
| `dividend` | 现金分红 | 不改变数量，记录分红金额 |
| `dividend_reinvest` | 红利再投资 | 增加数量、增加成本 |

**创建交易必填**: `userId`, `holdingId`, `type`, `date`

**交易数据模型**:
```typescript
{
  id: number
  userId: number
  holdingId: number
  type: 'buy' | 'sell' | 'dividend' | 'dividend_reinvest'
  date: string                    // 'YYYY-MM-DD'
  quantity?: number               // 股数
  price?: number                  // 成交价
  fee?: number                    // 手续费
  perShare?: number               // 每股分红 (dividend)
  total?: number                  // 分红总金额 (dividend)
  note?: string                   // 备注
  nav?: number                    // 净值 (QDII)
  createdAt: string
}
```

---

### 3.4 指标计算 (Metrics)

| 方法 | 路径 | 说明 | 查询参数 | 响应 |
|------|------|------|----------|------|
| GET | `/api/holdings/:id/metrics` | 单持仓指标 | — | `HoldingMetrics` |
| GET | `/api/portfolio/metrics?userId=1` | 组合指标 | `userId` | `PortfolioMetrics` |

---

### 3.5 行情数据 (Quotes)

| 方法 | 路径 | 说明 | 查询参数 | 响应 |
|------|------|------|----------|------|
| GET | `/api/quotes` | 获取全部行情 (本地缓存) | — | `Quote[]` |
| GET | `/api/quotes?codes=601398,600519` | 批量获取行情 | `codes`: 逗号分隔代码 | `Quote[]` |
| GET | `/api/quotes?codes=601398&refresh=1` | 强制刷新实时行情 | `refresh=1` | `Quote[]` |
| POST | `/api/quotes/refresh` | 全量刷新行情 | — | `Quote[]` |

**行情数据模型**:
```typescript
{
  code: string
  price: number
  changePercent: number           // 百分比
  nav?: number                    // 净值 (QDII-ETF)
  premiumRate?: number            // 溢价率
  updatedAt: string
}
```

---

### 3.6 搜索与股票信息 (Search)

| 方法 | 路径 | 说明 | 查询参数 | 响应 |
|------|------|------|----------|------|
| GET | `/api/stocks?keyword=601398` | 按代码/名称搜索 | `keyword` | `SearchResult[]` |
| GET | `/api/stocks/:code` | 获取股票详细信息 | — | `StockInfo` |
| GET | `/api/stocks/:code/quote?refresh=1` | 获取单只股票行情 | `refresh` | `RealtimeQuote` |
| GET | `/api/stocks/:code/fund-nav` | 获取基金净值 | — | `FundNav` |

**搜索结果**:
```typescript
{
  code: string        // '601398'
  name: string        // '工商银行'
  type: string        // 'stock' | 'etf' | 'fund'
  exchange: string    // 'SH' | 'SZ' | 'BJ'
}
```

**实时行情** (来自新浪财经):
```typescript
{
  code: string
  name: string
  price: number
  open: number
  prevClose: number
  high: number
  low: number
  volume: number              // 成交量 (手)
  amount: number              // 成交额
  changePercent: number       // 涨跌幅 (%)
  changeAmount: number        // 涨跌额
  updateTime: string          // '2026-07-26 15:00:00'
}
```

**基金净值** (来自东方财富):
```typescript
{
  code: string
  name: string
  nav: number                 // 单位净值
  accNav: number              // 累计净值
  navDate: string             // 净值日期
  estimateNav: number         // 估算净值
  estimateChange: number      // 估算涨跌幅 (%)
  updateTime: string
}
```

---

### 3.7 健康检查

| 方法 | 路径 | 说明 | 响应 |
|------|------|------|------|
| GET | `/api/health` | 服务器健康检查 | `{ status: 'ok', time: 'ISO-8601' }` |

---

## 四、数据库表结构

### 4.1 users — 用户表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 主键 |
| wx_openid | TEXT | UNIQUE NOT NULL | 微信 OpenID |
| nickname | TEXT | DEFAULT '' | 昵称 |
| avatar_url | TEXT | DEFAULT '' | 头像 URL |
| settings | TEXT | DEFAULT '{}' | 用户设置 (JSON) |
| created_at | TEXT | DEFAULT datetime('now') | 创建时间 |

### 4.2 holdings — 持仓表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 主键 |
| user_id | INTEGER | NOT NULL, FK → users.id | 所属用户 |
| code | TEXT | NOT NULL | 证券代码 |
| name | TEXT | NOT NULL | 证券名称 |
| type | TEXT | NOT NULL, CHECK (stock/etf/qdii_etf/fund) | 证券类型 |
| quantity | INTEGER | NOT NULL | 当前持仓数量 |
| cost_price | REAL | NOT NULL | 平均成本价 |
| cost_nav | REAL | — | 成本净值 |
| cost_method | TEXT | NOT NULL, CHECK (avg/fifo) | 成本计算方法 |
| sort_order | INTEGER | DEFAULT 0 | 排序 |
| **baseline_quantity** | INTEGER | NOT NULL DEFAULT 0 | **基准数量 (创建时锁定)** |
| **baseline_cost_price** | REAL | NOT NULL DEFAULT 0 | **基准成本价 (创建时锁定)** |
| created_at | TEXT | DEFAULT datetime('now') | 创建时间 |

### 4.3 transactions — 交易表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 主键 |
| user_id | INTEGER | NOT NULL, FK → users.id | 所属用户 |
| holding_id | INTEGER | NOT NULL, FK → holdings.id | 关联持仓 |
| type | TEXT | NOT NULL, CHECK (buy/sell/dividend/dividend_reinvest) | 交易类型 |
| date | TEXT | NOT NULL | 交易日期 'YYYY-MM-DD' |
| quantity | INTEGER | — | 交易数量 |
| price | REAL | — | 成交价格 |
| fee | REAL | DEFAULT 0 | 手续费 |
| per_share | REAL | — | 每股分红金额 |
| total | REAL | — | 分红总金额 |
| note | TEXT | — | 备注 |
| nav | REAL | — | 净值 |
| created_at | TEXT | DEFAULT datetime('now') | 创建时间 |

### 4.4 quotes — 行情缓存表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| code | TEXT | PRIMARY KEY | 证券代码 |
| price | REAL | NOT NULL | 当前价格 |
| change_percent | REAL | DEFAULT 0 | 涨跌幅 (%) |
| nav | REAL | — | 净值 |
| premium_rate | REAL | — | 溢价率 (%) |
| updated_at | TEXT | DEFAULT datetime('now') | 更新时间 |

### 4.5 stock_info — 股票信息表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| code | TEXT | PRIMARY KEY | 证券代码 |
| name | TEXT | NOT NULL | 名称 |
| type | TEXT | NOT NULL | 类型 |
| exchange | TEXT | — | 交易所 |
| industry | TEXT | — | 行业 |
| updated_at | TEXT | DEFAULT datetime('now') | 更新时间 |

### 4.6 dividend_history — 分红历史表

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | INTEGER | PRIMARY KEY AUTOINCREMENT | 主键 |
| code | TEXT | NOT NULL | 证券代码 |
| ex_date | TEXT | — | 除权除息日 |
| pay_date | TEXT | — | 派息日 |
| per_share | REAL | — | 每股分红 |
| total_amount | REAL | — | 分红总额 |
| source | TEXT | — | 数据来源 |
| created_at | TEXT | DEFAULT datetime('now') | 创建时间 |

---

## 五、核心业务逻辑

### 5.1 持仓自动重算 (`holding-recalc.ts`)

**触发时机**: 每次创建/更新/删除交易时自动调用。

**核心算法**:
```
1. 读取持仓的 baseline_quantity (创建时锁定的初始数量)
2. 读取该持仓的全部交易记录
3. 计算交易导致的数量变化量 (txDeltaQty):
   - buy:        +quantity
   - sell:       -quantity
   - dividend_reinvest: +quantity
   - dividend:   不影响数量
4. 最终数量 = baseline_quantity + txDeltaQty
5. 计算加权平均成本价:
   - 基准成本 = baselineQuantity × baselineCostPrice
   - 交易成本 = Σ(qty × price + fee) for buy + dividend_reinvest
   - 平均成本 = (基准成本 + 交易成本) / (基准数量 + 交易买入数量)
6. UPDATE holdings SET quantity, cost_price WHERE id = ?
```

**设计要点**:
- `baseline_quantity` 在创建持仓时锁定，后续交易在此基础上累加
- 保证删除全部交易后，持仓可回到初始状态
- 删除持仓时会级联删除所有关联交易

### 5.2 持仓指标计算 (`metrics.ts`)

**核心指标**:

| 指标 | 公式 | 范围限制 |
|------|------|----------|
| 总投入 | Σ(buy: qty×price+fee) | — |
| 总收回 | Σ(sell: qty×price-fee) + Σ(dividend: per_share×quantity) | — |
| 累计分红 | Σ(dividend: total or per_share×quantity) | — |
| 当前市值 | quantity × 当前价格 | — |
| 已实现盈亏 | 卖出收入 - 对应成本 | — |
| 未实现盈亏 | 当前市值 - 成本基数 | — |
| 总盈亏 | 已实现盈亏 + 未实现盈亏 | — |
| 收益率 | 总盈亏 / 总投入 × 100% | — |
| 分红收益率 | 累计分红 / 总投入 × 100% | — |
| 价差收益率 | 未实现盈亏 / 成本基数 × 100% | — |
| 持有天数 | (今天 - 首次买入日) | ≥1 |
| **年化收益率** | (1 + 收益率)^(365/持有天数) - 1 | **-100% ~ 500%** |
| 年化分红率 | 分红收益率 / (持有天数/365) | 0 ~ 500% |
| 分红频率 | 分红次数 / (持有天数/365) | — |

**风险指标**:
| 指标 | 说明 |
|------|------|
| 最大回撤 | 基于买入价序列计算 |
| 波动率 | 日收益率标准差 × √252 × 100% (年化) |

### 5.3 组合指标计算

| 指标 | 公式 |
|------|------|
| 总市值 | Σ(持仓.currentValue) |
| 总成本 | Σ(持仓.totalInvested) |
| 总盈亏 | Σ(持仓.totalPnL) |
| 组合收益率 | 总盈亏 / 总成本 × 100% |
| 分红贡献度 | 累计分红 / 总盈亏 × 100% |
| 最佳持仓 | 收益率最高的持仓 |
| 最差持仓 | 收益率最低的持仓 |
| 集中度 | Σ(持仓权重²) — 衡量组合分散程度 |

### 5.4 市场数据服务 (`market-data.ts`)

**数据源与解析**:

| 功能 | 数据源 | 解析方式 |
|------|--------|----------|
| 实时行情 | `hq.sinajs.cn/list=sh601398,sz000001` | 新浪行情字符串，逗号分隔 32 个字段 |
| 股票搜索 | `suggest3.sinajs.cn/suggest/key=xxx` | 回调 JSON p，正则提取 `var suggestion = {...}` |
| 基金净值 | `fundgz.1234567.com.cn/js/513100.js` | JSONP `jsonpgz({...})` |

**证券代码前缀推断**:
```
6xx / 5xx / 9xx  → sh (上海)
0xx / 1xx / 2xx / 3xx → sz (深圳)
4xx / 8xx → bj (北京)
```

**本地行情缓存**: 所有行情数据会自动缓存到 `quotes` 表，支持离线查看。

---

## 六、数据流向

### 6.1 交易驱动持仓更新

```
POST /api/transactions
  → 写入 transactions 表
  → 调用 recalcHoldingFromTransactions(holdingId)
  → 读取该持仓的 baseline_quantity + 全部交易
  → 计算最终数量和平均成本
  → UPDATE holdings
  → 返回交易记录
```

### 6.2 指标查询流程

```
GET /api/holdings/:id/metrics
  → 读取 holding (持仓表)
  → 读取该 holding 的全部 transactions
  → 读取 quotes (行情表)
  → calcHoldingMetrics(holding, transactions, quote)
  → 返回 HoldingMetrics
```

### 6.3 行情获取流程

```
GET /api/quotes?codes=601398,600519
  → 默认: 返回本地缓存 (quotes 表)
  → refresh=1: 调用 getRealtimeQuotes(codes)
      → httpGet(Sina API)
      → parseSinaQuotes (解析 + 写入/更新 quotes 表)
      → 返回实时行情
```

---

## 七、配置与部署

### 7.1 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | `3001` | 服务监听端口 |
| 无 | — | 其他配置均为硬编码或数据库配置 |

### 7.2 启动模式

```bash
# 开发模式 (热重载)
cd server
npm run dev

# 生产模式
npm run build   # tsc 编译
npm start       # node dist/index.js
```

### 7.3 数据库文件

数据库文件位于 `server/data/dividend.db`，首次启动时自动创建。

- **备份**: 直接复制 `.db` 文件即可
- **重置**: 删除 `.db` 文件后重启，将自动重建（种子数据仅在首次启动时填充）

### 7.4 依赖清单

**运行时依赖** (production):
- `express` ^4.21.0
- `cors` ^2.8.5
- `zod` ^3.23.8
- `node:sqlite` (Node.js 18+ 内置)

**开发依赖** (devDependencies):
- `tsx` ^4.19.0 — TypeScript 执行器
- `typescript` ^5.6.0
- `@types/express` ^4.17.21
- `@types/cors` ^2.8.17
- `@types/node` ^22.0.0