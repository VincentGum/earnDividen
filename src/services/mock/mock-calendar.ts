import { getDB } from './db'
import type { CalendarEvent } from '@/models/holding'

export async function getCalendarEvents(year: number, month: number): Promise<CalendarEvent[]> {
  const db = getDB()
  const events: CalendarEvent[] = []

  // 从分红记录生成三色事件：登记日、除权日、派息日
  db.dividends.forEach((d, idx) => {
    const h = db.holdings.find(h => h.id === d.holdingId)
    if (!h) return

    // 登记日
    if (d.recordDate) {
      const date = new Date(d.recordDate)
      if (date.getFullYear() === year && date.getMonth() + 1 === month) {
        events.push({
          id: 3000 + idx * 10 + 1,
          holdingId: d.holdingId,
          code: h.code,
          name: h.name,
          date: d.recordDate,
          type: 'record',
          perShare: d.perShare,
          total: d.total,
          isPredicted: false
        })
      }
    }

    // 除权日
    if (d.exDate) {
      const date = new Date(d.exDate)
      if (date.getFullYear() === year && date.getMonth() + 1 === month) {
        events.push({
          id: 3000 + idx * 10 + 2,
          holdingId: d.holdingId,
          code: h.code,
          name: h.name,
          date: d.exDate,
          type: 'ex',
          perShare: d.perShare,
          total: d.total,
          isPredicted: false
        })
      }
    }

    // 派息日
    if (d.payDate) {
      const date = new Date(d.payDate)
      if (date.getFullYear() === year && date.getMonth() + 1 === month) {
        events.push({
          id: 3000 + idx * 10 + 3,
          holdingId: d.holdingId,
          code: h.code,
          name: h.name,
          date: d.payDate,
          type: 'pay',
          perShare: d.perShare,
          total: d.total,
          isPredicted: false
        })
      }
    }
  })

  // Mock 预测事件（基于历史分红规律推算未来月份）
  const validDaysInMonth = new Date(year, month, 0).getDate()
  const predictions: CalendarEvent[] = [
    { id: 2001, holdingId: 3, code: '600036', name: '招商银行', date: `${year}-${String(month).padStart(2,'0')}-${Math.min(18, validDaysInMonth)}`, type: 'pay', perShare: 0.85, total: 425, isPredicted: true },
    { id: 2002, holdingId: 4, code: '510300', name: '沪深300ETF', date: `${year}-${String(month).padStart(2,'0')}-${Math.min(25, validDaysInMonth)}`, type: 'pay', perShare: 0.12, total: 240, isPredicted: true },
  ]

  predictions.forEach(p => {
    const date = new Date(p.date)
    if (date.getFullYear() === year && date.getMonth() + 1 === month) {
      events.push(p)
    }
  })

  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}
