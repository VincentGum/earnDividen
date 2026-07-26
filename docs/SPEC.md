# 股息复利 - MVP 产品规格说明书 (SPEC)

> 版本：v1.0  
> 更新：2026-07-26  
> 状态：开发中

---

## 1. 产品概述

**股息复利** 是一款面向 A 股散户投资者的微信小程序，核心定位为「持仓管理 + 分红追踪 + 复利计算器」。

### 1.1 核心价值
- **记录一切**：用户可以记录每笔买卖交易和分红派发
- **看清收益**：基于交易流水自动计算持仓的盈亏、收益率、年化回报等指标
- **追踪分红**：日历视图展示历史分红，预估未来分红
- **复利规划**：基于分红再投资假设，预估长期复利增长

### 1.2 MVP 范围 (Phase 1)
| 模块 | 功能 | 优先级 |
|------|------|--------|
| 持仓管理 | 添加/编辑/删除持仓 | P0 |
| 交易记录 | 买卖/分红/分红再投资的增删改查 | P0 |
| 指标计算 | 持仓维度 + 组合维度的盈亏分析 | P0 |
| 行情数据 | 实时价格、基金净值 | P0 |
| 搜索功能 | 股票/基金模糊搜索 | P0 |
| 分红日历 | 历史分红时间线 | P1 |

---

## 2. 当前现状

### 2.1 已完成
- ✅ 前端基础框架（UniApp + Vue3 + Pinia）
- ✅ 后端基础框架（Node.js + Express + SQLite）
- ✅ 持仓 CRUD API
- ✅ 交易记录 CRUD API（缺 PUT）
- ✅ 行情 Mock API
- ✅ 前端-后端对接完成
- ✅ 前端指标计算逻辑（calculator.ts）

### 2.2 待开发
- ❌ 后端指标计算模块
- ❌ 金融数据第三方 API 对接
- ❌ 交易记录 PUT 接口
- ❌ 组合维度指标 API
- ❌ 自动化测试

---

## 3. 数据模型设计

### 3.1 核心表结构

#### users - 用户表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| wx_openid | TEXT UNIQUE | 微信 openid |
| nickname | TEXT | 昵称 |
| avatar_url | TEXT | 头像 |
| settings | TEXT(JSON) | 用户设置 |
| created_at | TEXT | 创建时间 |

#### holdings - 持仓表（快照表）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| user_id | INTEGER FK | 用户 ID |
| code | TEXT | 证券代码（如 601398） |
| name | TEXT | 证券名称 |
| type | TEXT | stock/etf/qdii_etf/fund |
| quantity | INTEGER | 当前持仓数量 |
| cost_price | REAL | 平均成本价 |
| cost_nav | REAL | 成本净值（QDII/基金） |
| cost_method | TEXT | 成本计算方法：avg/fifo |
| sort_order | INTEGER | 排序 |
| created_at | TEXT | 创建时间 |

> **设计决策**：持仓表采用「快照模式」，每次交易变更时自动重新计算持仓的 quantity 和 cost_price。这样读取快，同时保留完整交易流水用于审计和深度分析。

#### transactions - 交易流水表
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| user_id | INTEGER FK | 用户 ID |
| holding_id | INTEGER FK | 持仓 ID |
| type | TEXT | buy/sell/dividend/dividend_reinvest |
| date | TEXT | 交易日期 YYYY-MM-DD |
| quantity | INTEGER | 数量 |
| price | REAL | 成交价格 |
| fee | REAL | 手续费 |
| per_share | REAL | 每股分红（dividend 类型） |
| total | REAL | 总金额 |
| note | TEXT | 备注 |
| nav | REAL | 净值（基金/QDII） |
| created_at | TEXT | 创建时间 |

#### quotes - 行情缓存表
| 字段 | 类型 | 说明 |
|------|------|------|
| code | TEXT PK | 证券代码 |
| price | REAL | 当前价格 |
| change_percent | REAL | 涨跌幅 % |
| nav | REAL | 净值 |
| premium_rate | REAL | 溢价率 % |
| updated_at | TEXT | 更新时间 |

#### stock_info - 证券基础信息表（新增）
| 字段 | 类型 | 说明 |
|------|------|------|
| code | TEXT PK | 证券代码 |
| name | TEXT | 证券名称 |
| type | TEXT | stock/etf/qdii_etf/fund |
| exchange | TEXT | 交易所：SH/SZ/HK |
| industry | TEXT | 行业分类 |
| updated_at | TEXT | 更新时间 |

#### dividend_history - 分红历史表（新增）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增主键 |
| code | TEXT | 证券代码 |
| ex_date | TEXT | 除权除息日 |
| pay_date | TEXT | 派息日 |
| per_share | REAL | 每股分红 |
| total_amount | REAL | 分红总额（估算） |
| source | TEXT | 数据来源 |
| created_at | TEXT | 创建时间 |

---

## 4. API 契约

### 4.1 认证
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/auth/login | 微信登录（Mock） |

### 4.2 持仓管理
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/holdings?userId=1 | 获取用户所有持仓 |
| GET | /api/holdings/:id | 获取单个持仓详情 |
| POST | /api/holdings | 新增持仓 |
| PUT | /api/holdings/:id | 更新持仓 |
| DELETE | /api/holdings/:id | 删除持仓（含关联交易） |

### 4.3 交易记录
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/transactions/holding/:holdingId | 获取某持仓的所有交易 |
| GET | /api/transactions/dividends?startDate=&endDate= | 获取分红记录（可按日期筛选） |
| POST | /api/transactions | 新增交易（自动更新持仓快照） |
| PUT | /api/transactions/:id | 更新交易（自动重算持仓快照） |
| DELETE | /api/transactions/:id | 删除交易（自动重算持仓快照） |

### 4.4 行情数据
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/quotes?codes=601398,513100 | 获取实时行情（支持批量） |
| POST | /api/quotes/refresh | 刷新所有行情 |

### 4.5 证券搜索（新增）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/search/stocks?keyword=工商 | 模糊搜索股票/基金 |
| GET | /api/stocks/:code | 获取证券基础信息 |

### 4.6 分红数据（新增）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/dividends/:code/history | 获取某证券的分红历史 |
| POST | /api/dividends/sync | 同步全部分红数据 |

### 4.7 指标计算（新增）
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/holdings/:id/metrics | 获取单个持仓的完整指标 |
| GET | /api/portfolio/metrics?userId=1 | 获取用户组合总指标 |
| GET | /api/holdings/:id/cashflow | 获取持仓现金流时间线 |

---

## 5. 指标定义

### 5.1 持仓维度指标

#### 基础指标
| 指标 | 计算方式 | 说明 |
|------|----------|------|
| totalInvested | Σ(buy.quantity × buy.price + buy.fee) | 总投入（买入总额+手续费） |
| totalReceived | Σ(sell.quantity × sell.price - sell.fee) + Σ(dividend.total) | 总收回（卖出收入+分红） |
| currentValue | holding.quantity × quote.price | 当前市值 |
| avgCostPrice | Σ(buy.quantity × buy.price + buy.fee) / Σ(buy.quantity) | 平均成本价（加权） |
| totalDividend | Σ(dividend.total) | 累计分红金额 |
| totalDividendShares | Σ(dividend.quantity) 或自动计算 | 累计分红份数 |

#### 盈亏指标
| 指标 | 计算方式 | 说明 |
|------|----------|------|
| realizedPnL | Σ(sell收入) - Σ(对应buy成本) - Σ(手续费) | 已实现盈亏（FIFO/加权） |
| unrealizedPnL | currentValue - (holding.quantity × avgCostPrice) | 未实现盈亏 |
| totalPnL | realizedPnL + unrealizedPnL | 总盈亏 |
| returnRate | totalPnL / totalInvested × 100 | 总收益率 % |
| dividendYield | totalDividend / totalInvested × 100 | 分红收益率 % |
| priceReturnRate | (currentValue - totalCost) / totalCost × 100 | 价差收益率 % |

#### 时间维度指标
| 指标 | 计算方式 | 说明 |
|------|----------|------|
| holdingDays | (now - firstBuyDate) / 86400000 | 持有天数 |
| annualizedReturn | (1 + returnRate)^(365/holdingDays) - 1 | 年化收益率 % |
| annualizedDividend | dividendYield × 365 / holdingDays (如有多次分红) | 年化分红率 % |
| dividendFrequency | 分红次数 / holdingYears | 每年分红次数 |

#### 风险指标
| 指标 | 计算方式 | 说明 |
|------|----------|------|
| maxDrawdown | max peak-to-trough decline (基于净值序列) | 最大回撤 % |
| volatility | StdDev(日收益率) × √252 | 年化波动率 % |

> **注**：MVP 阶段风险指标可后续补充，优先实现基础指标。

### 5.2 组合维度指标

| 指标 | 计算方式 | 说明 |
|------|----------|------|
| totalPortfolioValue | Σ(currentValue of all holdings) | 组合总市值 |
| totalPortfolioCost | Σ(totalInvested of all holdings) | 组合总成本 |
| totalPortfolioPnL | Σ(totalPnL of all holdings) | 组合总盈亏 |
| portfolioReturnRate | totalPortfolioPnL / totalPortfolioCost × 100 | 组合收益率 % |
| totalDividendIncome | Σ(totalDividend of all holdings) | 累计分红收入 |
| dividendContribution | totalDividendIncome / totalPortfolioPnL × 100 | 分红对总收益贡献 % |
| holdingsCount | 持仓标的数量 | 持仓数 |
| concentration | Σ(单个持仓市值 / 总市值)² | 集中度（HHI 指数） |

---

## 6. 金融数据第三方 API 选型

### 6.1 选型方案

针对中国 A 股市场，采用「新浪财经 + 东方财富」组合方案：

| 用途 | API | 优势 | 劣势 |
|------|-----|------|------|
| 实时行情 | 新浪财经 HTTP API | 免费、无需 key、响应快 | 非官方，可能变动 |
| 股票搜索 | 新浪财经 suggest API | 支持拼音/代码/名称 | 基金搜索较弱 |
| 基金净值 | 东方财富 API | 基金数据全、准确 | 需要解析 HTML/JS |
| 分红历史 | 东方财富/同花顺 | 数据准确 | 反爬严格 |

### 6.2 新浪财经 API 示例

```
# 实时行情（股票）
GET https://hq.sinajs.cn/list=sh601398,sz000001

# 股票搜索（联想）
GET https://suggest3.sinajs.cn/suggest/key=工商&name=suggest

# 基金净值
GET https://fundgz.1234567.com.cn/js/513100.js
```

### 6.3 降级策略
- 外部 API 调用失败时，使用本地缓存数据
- 行情数据每 30 秒自动刷新
- 搜索结果缓存 10 分钟

---

## 7. 技术栈

### 7.1 后端
- **运行时**：Node.js v24（使用内置 `node:sqlite`）
- **框架**：Express 4.x
- **数据库**：SQLite（通过 `node:sqlite/DatabaseSync`）
- **验证**：Zod（请求参数校验）
- **调度**：node-cron（定时刷新行情，可选）

### 7.2 前端
- **框架**：UniApp + Vue 3 + TypeScript
- **状态**：Pinia
- **样式**：SCSS
- **构建**：Vite

### 7.3 部署
- **当前**：本地开发（localhost:3001）
- **目标**：轻量级云服务器（PM2 守护 + Nginx 反向代理）
- **数据库迁移**：SQLite → MySQL/PostgreSQL（未来用户量大时）

---

## 8. 实施计划

### Phase 1：后端 MVP（当前阶段）
1. ✅ 搭建后端框架
2. ✅ 持仓 CRUD
3. ✅ 交易 CRUD（缺 PUT）
4. ⬜ 添加交易 PUT 接口
5. ⬜ 实现后端指标计算模块
6. ⬜ 实现金融数据 API 对接
7. ⬜ 编写自动化测试

### Phase 2：前端对接与完善
1. ⬜ 前端切换到消费后端指标 API
2. ⬜ 搜索功能对接
3. ⬜ 行情自动刷新
4. ⬜ 分红日历视图

### Phase 3：上线准备
1. ⬜ 部署到云服务器
2. ⬜ 域名备案 + HTTPS
3. ⬜ 微信小程序审核
4. ⬜ 灰度发布

---

## 附录 A：交易类型说明

| 类型 | 说明 | 对持仓的影响 |
|------|------|-------------|
| buy | 买入 | quantity ↑，重新计算 avgCostPrice |
| sell | 卖出 | quantity ↓，avgCostPrice 不变（卖出不改变成本） |
| dividend | 现金分红 | quantity 不变，记录分红金额 |
| dividend_reinvest | 分红再投资 | quantity ↑（用分红买入），avgCostPrice 重新计算 |

## 附录 B：成本计算方法

- **avg（加权平均）**：所有买入的加权平均价
  ```
  avgCostPrice = Σ(buy.quantity × buy.price + buy.fee) / Σ(buy.quantity)
  ```

- **fifo（先进先出）**：卖出时按最早买入的批次计算成本
  ```
  剩余批次按买入时间排序，卖出时依次扣减最早批次
  ```

## 附录 C：证券类型

| 类型 | 说明 | 特殊处理 |
|------|------|----------|
| stock | 普通股票 | - |
| etf | 场内 ETF | 支持溢价率计算 |
| qdii_etf | QDII ETF | 需要净值(nav)数据，计算溢价收益 |
| fund | 场外基金 | 使用净值而非价格 |
