import { CONFIG } from './config'
import * as mock from './mock/mock-quote'
import { api } from '@/utils/api'
import type { Quote } from '@/models/holding'

export async function getQuote(code: string): Promise<Quote | undefined> {
  if (CONFIG.USE_MOCK) return mock.getQuote(code)
  const quotes = await api.get<Quote[]>(`/quotes?codes=${code}`)
  return quotes[0]
}

export async function getQuotes(codes: string[]): Promise<Quote[]> {
  if (CONFIG.USE_MOCK) return mock.getQuotes(codes)
  if (codes.length === 0) return api.get<Quote[]>('/quotes')
  return api.get<Quote[]>(`/quotes?codes=${codes.join(',')}`)
}

export async function refreshQuotes(): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.refreshQuotes()
  await api.post('/quotes/refresh')
}
