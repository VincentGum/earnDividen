import { getDB, persistDB, nextId } from './db'
import type { Holding } from '@/models/holding'

export async function getHoldings(): Promise<Holding[]> {
  return getDB().holdings.sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getHoldingById(id: number): Promise<Holding | undefined> {
  return getDB().holdings.find(h => h.id === id)
}

export async function addHolding(data: Omit<Holding, 'id' | 'createdAt'>): Promise<Holding> {
  const db = getDB()
  const holding: Holding = {
    ...data,
    id: nextId('holding'),
    createdAt: new Date().toISOString()
  }
  db.holdings.push(holding)
  persistDB()
  return holding
}

export async function updateHolding(id: number, data: Partial<Holding>): Promise<Holding> {
  const db = getDB()
  const idx = db.holdings.findIndex(h => h.id === id)
  if (idx === -1) throw new Error('Holding not found')
  db.holdings[idx] = { ...db.holdings[idx], ...data }
  persistDB()
  return db.holdings[idx]
}

export async function deleteHolding(id: number): Promise<void> {
  const db = getDB()
  db.holdings = db.holdings.filter(h => h.id !== id)
  db.transactions = db.transactions.filter(t => t.holdingId !== id)
  db.dividends = db.dividends.filter(d => d.holdingId !== id)
  persistDB()
}

export async function searchStocks(keyword: string): Promise<{code: string; name: string; market: string}[]> {
  const mockStocks = [
    { code: '601398', name: '工商银行', market: 'A股' },
    { code: '600036', name: '招商银行', market: 'A股' },
    { code: '000001', name: '平安银行', market: 'A股' },
    { code: '601288', name: '农业银行', market: 'A股' },
    { code: '601939', name: '建设银行', market: 'A股' },
    { code: '513100', name: '纳指ETF', market: 'A股' },
    { code: '510300', name: '沪深300ETF', market: 'A股' },
    { code: '000858', name: '五粮液', market: 'A股' },
    { code: '00700', name: '腾讯控股', market: '港股' },
  ]
  if (!keyword) return []
  return mockStocks.filter(s => s.code.includes(keyword) || s.name.includes(keyword))
}
