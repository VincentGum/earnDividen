import { getDB } from './db'
import type { Quote } from '@/models/holding'

export async function getQuote(code: string): Promise<Quote | undefined> {
  return getDB().quotes.find(q => q.code === code)
}

export async function getQuotes(codes: string[]): Promise<Quote[]> {
  if (codes.length === 0) return getDB().quotes
  return getDB().quotes.filter(q => codes.includes(q.code))
}

export async function refreshQuotes(): Promise<void> {
  // Mock：模拟行情刷新，给价格加一点随机波动
  const db = getDB()
  db.quotes.forEach(q => {
    const change = (Math.random() - 0.5) * 0.02
    q.price = Math.max(0.01, Number((q.price * (1 + change)).toFixed(3)))
    q.changePercent = Number((change * 100).toFixed(2))
    q.updatedAt = new Date().toISOString()
  })
}
