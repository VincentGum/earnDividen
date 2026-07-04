import * as quoteService from './quote-service'

export async function getMarketPrices(): Promise<Record<string, { price: number; changePercent: number }>> {
  const quotes = await quoteService.getQuotes([])
  const result: Record<string, { price: number; changePercent: number }> = {}
  quotes.forEach(q => {
    result[q.code] = { price: q.price, changePercent: q.changePercent }
  })
  return result
}