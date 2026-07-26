import * as quoteService from './quote-service'
import { CONFIG } from './config'
import type { Quote } from '@/models/holding'

export async function getMarketPrices(): Promise<Record<string, Quote>> {
  if (CONFIG.USE_MOCK) {
    const quotes = await quoteService.getQuotes([])
    const result: Record<string, Quote> = {}
    quotes.forEach(q => {
      result[q.code] = {
        code: q.code,
        price: q.price,
        changePercent: q.changePercent,
        nav: q.nav,
        premiumRate: q.premiumRate,
        updatedAt: q.updatedAt
      }
    })
    return result
  }

  const quotes = await quoteService.getQuotes([])
  const result: Record<string, Quote> = {}
  quotes.forEach(q => {
    result[q.code] = q
  })
  return result
}
