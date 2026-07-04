import { CONFIG } from './config'
import * as mock from './mock/mock-quote'
import type { Quote } from '@/models/holding'

export async function getQuote(code: string): Promise<Quote | undefined> {
  if (CONFIG.USE_MOCK) return mock.getQuote(code)
  throw new Error('Real API not implemented')
}

export async function getQuotes(codes: string[]): Promise<Quote[]> {
  if (CONFIG.USE_MOCK) return mock.getQuotes(codes)
  throw new Error('Real API not implemented')
}

export async function refreshQuotes(): Promise<void> {
  if (CONFIG.USE_MOCK) return mock.refreshQuotes()
  throw new Error('Real API not implemented')
}
