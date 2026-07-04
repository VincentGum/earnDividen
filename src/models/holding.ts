export type HoldingType = 'stock' | 'etf' | 'qdii_etf' | 'fund'

export interface Holding {
  id: number
  userId: number
  code: string
  name: string
  type: HoldingType
  quantity: number
  costPrice: number
  costNav?: number
  costMethod: 'avg' | 'fifo'
  sortOrder: number
  createdAt: string
}

export interface Transaction {
  id: number
  userId: number
  holdingId: number
  type: 'buy' | 'sell' | 'dividend' | 'dividend_reinvest'
  date: string
  quantity?: number
  price?: number
  fee?: number
  perShare?: number
  total?: number
  note?: string
  nav?: number
  createdAt: string
}

export interface DividendRecord {
  id: number
  userId: number
  holdingId: number
  exDate?: string
  payDate?: string
  recordDate?: string
  perShare: number
  total: number
  quantity: number
  reinvested: boolean
  source?: string
  createdAt: string
}

export interface Quote {
  code: string
  price: number
  changePercent: number
  nav?: number
  premiumRate?: number
  updatedAt: string
}

export interface ReturnBreakdown {
  dividendReturn: { amount: number; percent: number }
  premiumReturn: { amount: number; percent: number }
  priceReturn: { amount: number; percent: number }
  totalReturn: { amount: number; percent: number }
  compoundEstimate: { year5: number; year10: number }
}

export interface User {
  id: number
  wxOpenid: string
  nickname?: string
  avatarUrl?: string
  vipExpireAt?: string
  settings: Record<string, any>
  createdAt: string
}

export interface CalendarEvent {
  id: number
  holdingId: number
  code: string
  name: string
  date: string
  type: 'record' | 'ex' | 'pay'
  perShare: number
  total: number
  isPredicted: boolean
}
