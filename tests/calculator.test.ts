import { describe, it, expect, beforeEach, vi } from 'vitest'
import { calcReturnBreakdown, calcCompound, formatMoney, formatMoneyDecimal, formatPercent } from '@/utils/calculator'
import type { Holding, Quote, Transaction } from '@/models/holding'

// ============================================================
// 1. formatMoney / formatMoneyDecimal / formatPercent
// ============================================================
describe('formatMoney', () => {
  it('应该正确格式化整数金额', () => {
    expect(formatMoney(12580)).toBe('¥12,580')
    expect(formatMoney(0)).toBe('¥0')
    expect(formatMoney(-100)).toBe('-¥100') // 负数在¥符号前
  })
})

describe('formatMoneyDecimal', () => {
  it('应该保留两位小数', () => {
    expect(formatMoneyDecimal(2.1)).toBe('¥2.10')
    expect(formatMoneyDecimal(0.5)).toBe('¥0.50')
    expect(formatMoneyDecimal(1234.567)).toBe('¥1,234.57')
  })
})

describe('formatPercent', () => {
  it('应该正确格式化百分比', () => {
    expect(formatPercent(12.9)).toBe('12.90%')
    expect(formatPercent(0)).toBe('0.00%')
    expect(formatPercent(-5.2)).toBe('-5.20%')
  })
})

// ============================================================
// 2. calcCompound 简单复利
// ============================================================
describe('calcCompound', () => {
  it('本金 1000，年化 5%，5 年后应为 1276.28', () => {
    const result = calcCompound(1000, 0.05, 5)
    expect(result).toBeCloseTo(1276.28, 1)
  })

  it('年化 0%，结果应等于本金', () => {
    expect(calcCompound(5000, 0, 10)).toBe(5000)
  })

  it('1 年后应等于本金 * (1+rate)', () => {
    expect(calcCompound(1000, 0.1, 1)).toBe(1100)
  })
})

// ============================================================
// 3. calcReturnBreakdown — 核心计算逻辑
// ============================================================
describe('calcReturnBreakdown', () => {
  const makeHolding = (overrides: Partial<Holding> = {}): Holding => ({
    id: 1, userId: 1, code: '601398', name: '工商银行', type: 'stock',
    quantity: 2000, costPrice: 4.8, costMethod: 'avg', sortOrder: 0,
    createdAt: '2025-06-15', ...overrides
  })

  const makeQuote = (overrides: Partial<Quote> = {}): Quote => ({
    code: '601398', price: 5.42, changePercent: 1.12,
    updatedAt: '2026-07-04', ...overrides
  })

  const now = new Date().toISOString()

  it('普通股票：分红+价差收益正确', () => {
    const holding = makeHolding({ quantity: 2000, costPrice: 4.8 })
    const quote = makeQuote({ price: 5.42 })
    const txs: Transaction[] = [
      { id: 1, userId: 1, holdingId: 1, type: 'buy', date: '2025-06-15', quantity: 2000, price: 4.8, fee: 5, createdAt: now },
      { id: 2, userId: 1, holdingId: 1, type: 'dividend', date: '2025-07-15', perShare: 0.293, total: 586, quantity: 2000, createdAt: now },
    ]
    const result = calcReturnBreakdown(holding, quote, txs)

    // 分红收益 = 586 / (2000*4.8) = 586/9600 = 6.10%
    expect(result.dividendReturn.amount).toBe(586)
    expect(result.dividendReturn.percent).toBeCloseTo(6.10, 1)

    // 价差收益 = (5.42-4.8)*2000 = 1240
    expect(result.priceReturn.amount).toBe(1240)
    expect(result.priceReturn.percent).toBeCloseTo(12.92, 1)

    // 普通股票无溢价
    expect(result.premiumReturn.amount).toBe(0)

    // 总收益 = 586 + 1240 = 1826
    expect(result.totalReturn.amount).toBe(1826)
  })

  it('QDII ETF：溢价收益正确计算', () => {
    const holding = makeHolding({ type: 'qdii_etf', quantity: 1000, costPrice: 2.1, code: '513100' })
    const quote = makeQuote({ code: '513100', price: 2.21, nav: 2.025 })
    const txs: Transaction[] = [
      { id: 1, userId: 1, holdingId: 1, type: 'buy', date: '2025-08-10', quantity: 1000, price: 2.1, fee: 3, createdAt: now },
      { id: 2, userId: 1, holdingId: 1, type: 'dividend', date: '2025-12-20', perShare: 0.38, total: 380, quantity: 1000, createdAt: now },
    ]
    const result = calcReturnBreakdown(holding, quote, txs)

    // 溢价收益 = 1000 * 2.025 * ((2.21-2.025)/2.025 - (2.1-2.025)/2.025)
    //             = 1000 * 2.025 * (0.09136 - 0.03704)
    //             = 1000 * 2.025 * 0.05432 = 110.0
    expect(result.premiumReturn.amount).toBeCloseTo(110, 5)
    expect(result.premiumReturn.amount).toBeGreaterThan(0)

    // 分红收益
    expect(result.dividendReturn.amount).toBe(380)
  })

  it('无交易记录时，分红为0', () => {
    const holding = makeHolding()
    const quote = makeQuote({ price: 5.0 })
    const result = calcReturnBreakdown(holding, quote, [])

    expect(result.dividendReturn.amount).toBe(0)
    expect(result.priceReturn.amount).toBeCloseTo((5.0 - 4.8) * 2000, 10) // 400
  })

  it('复利预估：year5 和 year10 都应该大于总成本', () => {
    const holding = makeHolding()
    const quote = makeQuote({ price: 5.42 })
    const txs: Transaction[] = [
      { id: 1, userId: 1, holdingId: 1, type: 'buy', date: '2025-06-15', quantity: 2000, price: 4.8, fee: 5, createdAt: now },
      { id: 2, userId: 1, holdingId: 1, type: 'dividend', date: '2025-07-15', perShare: 0.293, total: 586, quantity: 2000, createdAt: now },
    ]
    const result = calcReturnBreakdown(holding, quote, txs)

    expect(result.compoundEstimate.year5).toBeGreaterThan(0)
    expect(result.compoundEstimate.year10).toBeGreaterThan(result.compoundEstimate.year5)
  })
})
