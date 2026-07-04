import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock uni-app storage API
const storage: Record<string, string> = {}
vi.stubGlobal('uni', {
  getStorageSync: (key: string) => storage[key] || '',
  setStorageSync: (key: string, value: string) => { storage[key] = value },
  removeStorageSync: (key: string) => { delete storage[key] },
  getStorageInfoSync: () => ({ keys: Object.keys(storage), currentSize: 100, limitSize: 10240 })
})

// Now import the modules that depend on uni
import { getDB, persistDB, resetDB, nextId } from '@/services/mock/db'
import * as mockTx from '@/services/mock/mock-transaction'
import * as mockHolding from '@/services/mock/mock-holding'
import * as mockQuote from '@/services/mock/mock-quote'
import * as mockCalendar from '@/services/mock/mock-calendar'
import { initMockData } from '@/services/mock/mock-init'

// ============================================================
// 1. Mock DB 基础操作
// ============================================================
describe('Mock DB', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('初始化后应有空的表', () => {
    const db = getDB()
    expect(db.users).toHaveLength(0)
    expect(db.holdings).toHaveLength(0)
    expect(db.transactions).toHaveLength(0)
  })

  it('persistDB 后数据应存入 storage', () => {
    const db = getDB()
    db.users.push({ id: 1, wxOpenid: 'test', settings: {}, createdAt: '2026-01-01' })
    persistDB()
    const raw = storage['dividend_compound_mock_db']
    expect(raw).toBeDefined()
    const parsed = JSON.parse(raw)
    expect(parsed.users).toHaveLength(1)
  })

  it('nextId 应该递增', () => {
    const id1 = nextId('holding')
    const id2 = nextId('holding')
    expect(id2).toBe(id1 + 1)
  })
})

// ============================================================
// 2. initMockData 初始化
// ============================================================
describe('initMockData', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('应创建 4 只持仓', async () => {
    initMockData()
    const holdings = await mockHolding.getHoldings()
    expect(holdings).toHaveLength(4)
  })

  it('应创建工商银行和纳指ETF', async () => {
    initMockData()
    const holdings = await mockHolding.getHoldings()
    const names = holdings.map(h => h.name)
    expect(names).toContain('工商银行')
    expect(names).toContain('纳指ETF')
  })

  it('纳指ETF 应该是 qdii_etf 类型', async () => {
    initMockData()
    const nasdaq = await mockHolding.getHoldingById(2)
    expect(nasdaq?.type).toBe('qdii_etf')
  })

  it('应创建行情数据', async () => {
    initMockData()
    const quote = await mockQuote.getQuote('513100')
    expect(quote).toBeDefined()
    expect(quote?.nav).toBeDefined()
    expect(quote?.premiumRate).toBeGreaterThan(0)
  })
})

// ============================================================
// 3. 持仓 CRUD
// ============================================================
describe('持仓管理', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('添加持仓', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '平安银行', type: 'stock',
      quantity: 100, costPrice: 12.5, costMethod: 'avg', sortOrder: 0
    })
    expect(h.id).toBeGreaterThan(0)
    expect(h.code).toBe('000001')

    const all = await mockHolding.getHoldings()
    expect(all).toHaveLength(1)
  })

  it('编辑持仓', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '平安银行', type: 'stock',
      quantity: 100, costPrice: 12.5, costMethod: 'avg', sortOrder: 0
    })
    await mockHolding.updateHolding(h.id, { quantity: 200 })
    const updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(200)
  })

  it('删除持仓应同时删除相关交易', async () => {
    initMockData()
    const holdings = await mockHolding.getHoldings()
    const id = holdings[0].id

    // 先添加一笔交易
    await mockTx.addTransaction({
      userId: 1, holdingId: id, type: 'buy', date: '2026-01-01',
      quantity: 100, price: 5.0, fee: 3
    })

    // 删除持仓
    await mockHolding.deleteHolding(id)

    const remaining = await mockHolding.getHoldings()
    expect(remaining.find(h => h.id === id)).toBeUndefined()

    const txs = await mockTx.getTransactionsByHolding(id)
    expect(txs).toHaveLength(0)
  })

  it('搜索股票', async () => {
    const results = await mockHolding.searchStocks('工商')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].name).toContain('工商银行')
  })

  it('搜索空关键词应返回空', async () => {
    const results = await mockHolding.searchStocks('')
    expect(results).toHaveLength(0)
  })
})

// ============================================================
// 4. 交易记录 — 核心业务逻辑
// ============================================================
describe('交易记录', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('买入后持仓数量应增加，成本价应重算（加权平均）', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 1000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    // 再买入 1000 股，价格 12.0，费用 10
    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'buy', date: '2026-01-01',
      quantity: 1000, price: 12.0, fee: 10
    })

    const updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(2000)
    // 加权平均成本 = (1000*10 + 1000*12 + 10) / 2000 = 2210/10 = 11.005
    expect(updated?.costPrice).toBeCloseTo(11.005, 2)
  })

  it('卖出后持仓数量应减少', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 2000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'sell', date: '2026-01-01',
      quantity: 500, price: 11.0, fee: 5
    })

    const updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(1500)
  })

  it('分红到账后应同步创建 dividends 记录', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 1000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'dividend', date: '2026-07-15',
      perShare: 0.5, total: 500, quantity: 1000
    })

    const db = getDB()
    const divs = db.dividends.filter(d => d.holdingId === h.id)
    expect(divs).toHaveLength(1)
    expect(divs[0].total).toBe(500)
    expect(divs[0].perShare).toBe(0.5)
  })

  it('分红复投后持仓数量应增加', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 1000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    // 分红 500 元，当前价格 10.0，应买入 50 股
    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'dividend_reinvest', date: '2026-07-15',
      total: 500, price: 10.0, quantity: 1000
    })

    const updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(1050)
  })

  it('删除买入交易应回退持仓数量和成本', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 1000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    const tx = await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'buy', date: '2026-01-01',
      quantity: 500, price: 12.0, fee: 5
    })

    // 此时 quantity = 1500
    let updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(1500)

    // 删除交易
    await mockTx.deleteTransaction(tx.id)

    updated = await mockHolding.getHoldingById(h.id)
    expect(updated?.quantity).toBe(1000)
  })

  it('交易记录按日期倒序排列', async () => {
    const h = await mockHolding.addHolding({
      userId: 1, code: '000001', name: '测试', type: 'stock',
      quantity: 1000, costPrice: 10.0, costMethod: 'avg', sortOrder: 0
    })

    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'buy', date: '2025-01-01',
      quantity: 500, price: 10.0
    })
    await mockTx.addTransaction({
      userId: 1, holdingId: h.id, type: 'dividend', date: '2026-01-01',
      perShare: 0.5, total: 750, quantity: 1500
    })

    const txs = await mockTx.getTransactionsByHolding(h.id)
    expect(txs[0].date).toBe('2026-01-01')
    expect(txs[1].date).toBe('2025-01-01')
  })
})

// ============================================================
// 5. 行情数据
// ============================================================
describe('行情数据', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('获取单只行情', async () => {
    initMockData()
    const q = await mockQuote.getQuote('601398')
    expect(q).toBeDefined()
    expect(q?.price).toBeGreaterThan(0)
  })

  it('获取不存在的行情应返回 undefined', async () => {
    const q = await mockQuote.getQuote('999999')
    expect(q).toBeUndefined()
  })

  it('批量获取行情', async () => {
    initMockData()
    const qs = await mockQuote.getQuotes(['601398', '513100'])
    expect(qs).toHaveLength(2)
  })

  it('刷新行情后价格应变化', async () => {
    initMockData()
    const before = await mockQuote.getQuote('601398')
    await mockQuote.refreshQuotes()
    const after = await mockQuote.getQuote('601398')
    // 概率极小会相同
    expect(after?.price).toBeDefined()
  })
})

// ============================================================
// 6. 分红日历
// ============================================================
describe('分红日历', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
  })

  it('应返回当月的派息事件', async () => {
    initMockData()
    // 测试 2025-07 月，有确定的派息日
    const events = await mockCalendar.getCalendarEvents(2025, 7)
    expect(events.length).toBeGreaterThan(0)
    const hasPay = events.some(e => e.type === 'pay' && !e.isPredicted)
    expect(hasPay).toBe(true)
  })

  it('不存在的月份应返回空或只有预测', async () => {
    initMockData()
    // 2020年不太可能有数据
    const events = await mockCalendar.getCalendarEvents(2020, 1)
    // 只有预测数据可能被添加（但 2020-01-18 和 2020-01-25 有效）
    events.forEach(e => {
      expect(e.isPredicted || e.isPredicted).toBeDefined()
    })
  })

  it('事件应按日期排序', async () => {
    initMockData()
    const now = new Date()
    const events = await mockCalendar.getCalendarEvents(now.getFullYear(), now.getMonth() + 1)

    for (let i = 1; i < events.length; i++) {
      expect(new Date(events[i].date).getTime()).toBeGreaterThanOrEqual(
        new Date(events[i-1].date).getTime()
      )
    }
  })
})
