import { describe, it, expect, vi } from 'vitest'
import { formatDate, getDaysSince, getMonthDays, getTodayStr } from '@/utils/date-util'

// ============================================================
// 1. formatDate
// ============================================================
describe('formatDate', () => {
  it('应正确格式化日期', () => {
    expect(formatDate('2026-07-04T00:00:00.000Z')).toBe('2026-07-04')
  })
})

// ============================================================
// 2. getDaysSince
// ============================================================
describe('getDaysSince', () => {
  it('同一天应返回 0', () => {
    const today = new Date().toISOString().split('T')[0]
    const days = getDaysSince(today)
    expect(days).toBe(0)
  })

  it('过去一天应返回 1', () => {
    const d = new Date()
    d.setDate(d.getDate() - 1)
    const days = getDaysSince(d.toISOString().split('T')[0])
    expect(days).toBe(1)
  })
})

// ============================================================
// 3. getMonthDays
// ============================================================
describe('getMonthDays', () => {
  it('2026年7月应有31天', () => {
    const days = getMonthDays(2026, 7)
    const currentMonthDays = days.filter(d => d.isCurrentMonth)
    expect(currentMonthDays).toHaveLength(31)
  })

  it('2026年2月应有28天（非闰年）', () => {
    const days = getMonthDays(2026, 2)
    const currentMonthDays = days.filter(d => d.isCurrentMonth)
    expect(currentMonthDays).toHaveLength(28)
  })

  it('2024年2月应有29天（闰年）', () => {
    const days = getMonthDays(2024, 2)
    const currentMonthDays = days.filter(d => d.isCurrentMonth)
    expect(currentMonthDays).toHaveLength(29)
  })

  it('2026年1月1日是周四（day=4）', () => {
    const days = getMonthDays(2026, 1)
    // Jan 1, 2026 is Thursday (day=4 in Sunday-based week)
    const firstDay = days.find(d => d.isCurrentMonth && d.date === 1)
    expect(firstDay?.day).toBe(4)
  })

  it('总天数应为 35 或 42（完整周）', () => {
    const days = getMonthDays(2026, 7)
    expect(days.length % 7).toBe(0)
    expect([35, 42]).toContain(days.length)
  })
})

// ============================================================
// 4. getTodayStr
// ============================================================
describe('getTodayStr', () => {
  it('应返回 YYYY-MM-DD 格式', () => {
    const result = getTodayStr()
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // 应该是今天的日期
    const today = new Date().toISOString().split('T')[0]
    expect(result).toBe(today)
  })
})
