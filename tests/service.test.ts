import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock uni-app storage API — 必须在 import 任何依赖 uni 的模块之前
const storage: Record<string, string> = {}
vi.stubGlobal('uni', {
  getStorageSync: (key: string) => storage[key] || '',
  setStorageSync: (key: string, value: string) => { storage[key] = value },
  removeStorageSync: (key: string) => { delete storage[key] },
  getStorageInfoSync: () => ({ keys: Object.keys(storage), currentSize: 100, limitSize: 10240 })
})

// 在 mock uni 之后 import 源码
import { resetDB } from '@/services/mock/db'
import { initMockData } from '@/services/mock/mock-init'
import * as holdingService from '@/services/holding-service'
import * as transactionService from '@/services/transaction-service'
import * as quoteService from '@/services/quote-service'
import * as calendarService from '@/services/calendar-service'
import * as userService from '@/services/user-service'
import { CONFIG } from '@/services/config'

// ============================================================
// Service 层接口测试 — Mock 模式
// ============================================================
describe('Service层接口测试', () => {
  beforeEach(() => {
    resetDB()
    Object.keys(storage).forEach(k => delete storage[k])
    initMockData()
  })

  it('CONFIG.USE_MOCK 应为 true', () => {
    expect(CONFIG.USE_MOCK).toBe(true)
  })

  it('holdingService.getHoldings 应返回 4 只持仓', async () => {
    const holdings = await holdingService.getHoldings()
    expect(holdings).toHaveLength(4)
  })

  it('holdingService.getHoldingById 应返回正确持仓', async () => {
    const h = await holdingService.getHoldingById(1)
    expect(h).toBeDefined()
    expect(h?.name).toBe('工商银行')
  })

  it('holdingService.addHolding 应成功添加', async () => {
    const h = await holdingService.addHolding({
      userId: 1, code: '000002', name: '测试ETF', type: 'etf',
      quantity: 500, costPrice: 1.5, costMethod: 'avg', sortOrder: 99
    })
    expect(h.id).toBeGreaterThan(0)
    const all = await holdingService.getHoldings()
    expect(all).toHaveLength(5)
  })

  it('holdingService.updateHolding 应成功更新', async () => {
    await holdingService.updateHolding(1, { quantity: 3000 })
    const h = await holdingService.getHoldingById(1)
    expect(h?.quantity).toBe(3000)
  })

  it('holdingService.deleteHolding 应成功删除', async () => {
    await holdingService.deleteHolding(4)
    const all = await holdingService.getHoldings()
    expect(all).toHaveLength(3)
    expect(all.find(h => h.id === 4)).toBeUndefined()
  })

  it('holdingService.searchStocks 应能搜索', async () => {
    const results = await holdingService.searchStocks('银行')
    expect(results.length).toBeGreaterThan(0)
  })

  it('transactionService.getTransactionsByHolding 应返回交易列表', async () => {
    const txs = await transactionService.getTransactionsByHolding(1)
    expect(txs.length).toBeGreaterThan(0)
    // 应按日期倒序
    for (let i = 1; i < txs.length; i++) {
      expect(new Date(txs[i].date).getTime()).toBeLessThanOrEqual(
        new Date(txs[i-1].date).getTime()
      )
    }
  })

  it('transactionService.addTransaction 买入应更新持仓', async () => {
    const before = await holdingService.getHoldingById(1)
    const beforeQty = before!.quantity

    await transactionService.addTransaction({
      userId: 1, holdingId: 1, type: 'buy', date: '2026-07-04',
      quantity: 100, price: 5.5, fee: 3
    })

    const after = await holdingService.getHoldingById(1)
    expect(after!.quantity).toBe(beforeQty + 100)
  })

  it('quoteService.getQuote 应返回行情', async () => {
    const q = await quoteService.getQuote('601398')
    expect(q).toBeDefined()
    expect(q!.price).toBeGreaterThan(0)
  })

  it('quoteService.getQuotes 应批量返回', async () => {
    const qs = await quoteService.getQuotes(['601398', '513100', '600036'])
    expect(qs).toHaveLength(3)
  })

  it('calendarService.getCalendarEvents 应返回事件', async () => {
    const events = await calendarService.getCalendarEvents(2025, 7)
    expect(Array.isArray(events)).toBe(true)
    expect(events.length).toBeGreaterThan(0)
  })

  it('userService.getCurrentUser 应返回用户', async () => {
    const user = await userService.getCurrentUser()
    expect(user).toBeDefined()
    expect(user!.nickname).toBe('Vincent')
  })

  it('userService.checkVipStatus 应返回免费用户', async () => {
    const status = await userService.checkVipStatus()
    expect(status.isVip).toBe(false)
  })
})
