import { CONFIG } from './config'
import * as mock from './mock/mock-calendar'
import { api } from '@/utils/api'
import type { CalendarEvent, Transaction } from '@/models/holding'

export async function getCalendarEvents(year: number, month: number): Promise<CalendarEvent[]> {
  if (CONFIG.USE_MOCK) return mock.getCalendarEvents(year, month)

  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const lastDay = new Date(year, month, 0).getDate()
  const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

  const txs = await api.get<Transaction[]>(`/transactions/dividends?startDate=${startDate}&endDate=${endDate}`)

  const events: CalendarEvent[] = []
  for (const tx of txs) {
    const holding = await api.get<{ code: string; name: string }>(`/holdings/${tx.holdingId}`).catch(() => ({ code: '?', name: '?' }))
    events.push({
      id: tx.id,
      holdingId: tx.holdingId,
      code: holding.code,
      name: holding.name,
      date: tx.date,
      type: 'pay',
      perShare: tx.perShare ?? 0,
      total: tx.total ?? 0,
      isPredicted: false
    })
  }

  return events
}
