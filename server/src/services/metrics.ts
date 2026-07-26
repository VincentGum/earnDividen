import db from '../db'

export interface HoldingMetrics {
  holdingId: number
  code: string
  name: string
  type: string
  quantity: number
  avgCostPrice: number
  totalInvested: number
  totalReceived: number
  totalDividend: number
  totalDividendShares: number
  currentPrice: number
  currentValue: number
  costBasis: number
  realizedPnL: number
  unrealizedPnL: number
  totalPnL: number
  returnRate: number
  dividendYield: number
  priceReturnRate: number
  holdingDays: number
  annualizedReturn: number
  annualizedDividend: number
  dividendCount: number
  dividendFrequency: number
  maxDrawdown: number
  volatility: number
  totalSharesBought: number
  totalSharesSold: number
  firstBuyDate: string | null
  lastBuyDate: string | null
}

export interface PortfolioMetrics {
  totalPortfolioValue: number
  totalPortfolioCost: number
  totalPortfolioPnL: number
  portfolioReturnRate: number
  totalDividendIncome: number
  dividendContribution: number
  holdingsCount: number
  realizedPnL: number
  unrealizedPnL: number
  bestPerformer: { code: string; name: string; returnRate: number } | null
  worstPerformer: { code: string; name: string; returnRate: number } | null
  allTimeHighWatermark: number
  currentConcentration: number
}

export interface Holding {
  id: number
  code: string
  name: string
  type: string
  quantity: number
  cost_price: number
  cost_nav: number | null
}

export interface Transaction {
  id: number
  type: 'buy' | 'sell' | 'dividend' | 'dividend_reinvest'
  date: string
  quantity: number | null
  price: number | null
  fee: number | null
  per_share: number | null
  total: number | null
  nav: number | null
}

export interface Quote {
  code: string
  price: number
  nav: number | null
  premium_rate: number | null
}

export function calcHoldingMetrics(
  holding: Holding,
  transactions: Transaction[],
  quote: Quote | null
): HoldingMetrics {
  const buyTxs = transactions.filter(t => t.type === 'buy' || t.type === 'dividend_reinvest')
  const sellTxs = transactions.filter(t => t.type === 'sell')
  const dividendTxs = transactions.filter(t => t.type === 'dividend')

  const totalSharesBought = buyTxs.reduce((s, t) => s + (t.quantity ?? 0), 0)
  const totalSharesSold = sellTxs.reduce((s, t) => s + (t.quantity ?? 0), 0)

  const totalInvested = buyTxs.reduce((s, t) => {
    const qty = t.quantity ?? 0
    const price = t.price ?? 0
    const fee = t.fee ?? 0
    return s + qty * price + fee
  }, 0)

  const sellRevenue = sellTxs.reduce((s, t) => {
    const qty = t.quantity ?? 0
    const price = t.price ?? 0
    const fee = t.fee ?? 0
    return s + qty * price - fee
  }, 0)

  const totalDividend = dividendTxs.reduce((s, t) => {
    if (t.total != null) return s + t.total
    return s + (t.per_share ?? 0) * (t.quantity ?? 0)
  }, 0)

  const totalReceived = sellRevenue + totalDividend

  const currentPrice = quote?.price ?? holding.cost_price
  const currentValue = holding.quantity * currentPrice

  const costBasis = holding.quantity * holding.cost_price

  const realizedPnL = sellRevenue - (sellTxs.reduce((s, t) => {
    const qty = t.quantity ?? 0
    return s + qty * holding.cost_price
  }, 0))

  const unrealizedPnL = currentValue - costBasis
  const totalPnL = realizedPnL + unrealizedPnL

  const returnRate = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0
  const dividendYield = totalInvested > 0 ? (totalDividend / totalInvested) * 100 : 0
  const priceReturnRate = costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0

  const sortedBuys = [...buyTxs].sort((a, b) => a.date.localeCompare(b.date))
  const firstBuyDate = sortedBuys.length > 0 ? sortedBuys[0].date : null
  const lastBuyDate = sortedBuys.length > 0 ? sortedBuys[sortedBuys.length - 1].date : null

  let holdingDays = 1
  if (firstBuyDate) {
    const start = new Date(firstBuyDate)
    const now = new Date()
    holdingDays = Math.max(Math.floor((now.getTime() - start.getTime()) / 86400000), 1)
  }
  const holdingYears = holdingDays / 365

  const annualizedReturn = holdingYears > 0 && returnRate > -100
    ? Math.min(Math.max((Math.pow(1 + returnRate / 100, 1 / Math.max(holdingYears, 0.01)) - 1) * 100, -100), 500)
    : 0

  const dividendCount = dividendTxs.length
  const annualizedDividend = holdingYears > 0 ? Math.min(dividendYield / holdingYears, 500) : 0
  const dividendFrequency = holdingYears > 0 ? dividendCount / holdingYears : 0

  const { maxDrawdown, volatility } = calcRiskMetrics(transactions, holding, quote)

  return {
    holdingId: holding.id,
    code: holding.code,
    name: holding.name,
    type: holding.type,
    quantity: holding.quantity,
    avgCostPrice: holding.cost_price,
    totalInvested: round2(totalInvested),
    totalReceived: round2(totalReceived),
    totalDividend: round2(totalDividend),
    totalDividendShares: totalDividend,
    currentPrice: round2(currentPrice),
    currentValue: round2(currentValue),
    costBasis: round2(costBasis),
    realizedPnL: round2(realizedPnL),
    unrealizedPnL: round2(unrealizedPnL),
    totalPnL: round2(totalPnL),
    returnRate: round2(returnRate),
    dividendYield: round2(dividendYield),
    priceReturnRate: round2(priceReturnRate),
    holdingDays,
    annualizedReturn: round2(annualizedReturn),
    annualizedDividend: round2(annualizedDividend),
    dividendCount,
    dividendFrequency: round2(dividendFrequency),
    maxDrawdown: round2(maxDrawdown),
    volatility: round2(volatility),
    totalSharesBought,
    totalSharesSold,
    firstBuyDate,
    lastBuyDate
  }
}

function calcRiskMetrics(
  transactions: Transaction[],
  holding: Holding,
  quote: Quote | null
): { maxDrawdown: number; volatility: number } {
  const buyTxs = transactions
    .filter(t => t.type === 'buy' || t.type === 'dividend_reinvest')
    .sort((a, b) => a.date.localeCompare(b.date))

  if (buyTxs.length === 0) {
    return { maxDrawdown: 0, volatility: 0 }
  }

  const startDate = buyTxs[0].date
  const start = new Date(startDate)
  const now = new Date()
  const days = Math.max(Math.floor((now.getTime() - start.getTime()) / 86400000), 1)

  const currentPrice = quote?.price ?? holding.cost_price
  const priceHistory: { date: string; price: number }[] = []

  for (let i = days; i >= 0; i--) {
    const d = new Date(start)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().slice(0, 10)

    const buyOnDay = buyTxs.find(t => t.date === dateStr)
    if (buyOnDay) {
      const p = buyOnDay.price ?? holding.cost_price
      priceHistory.push({ date: dateStr, price: p })
    }
  }

  priceHistory.push({ date: now.toISOString().slice(0, 10), price: currentPrice })

  if (priceHistory.length < 2) {
    return { maxDrawdown: 0, volatility: 0 }
  }

  let peak = priceHistory[0].price
  let maxDd = 0
  const returns: number[] = []

  for (let i = 0; i < priceHistory.length; i++) {
    if (priceHistory[i].price > peak) {
      peak = priceHistory[i].price
    }
    const dd = (peak - priceHistory[i].price) / peak
    if (dd > maxDd) maxDd = dd

    if (i > 0) {
      const prev = priceHistory[i - 1].price
      if (prev > 0) {
        returns.push((priceHistory[i].price - prev) / prev)
      }
    }
  }

  const meanReturn = returns.length > 0
    ? returns.reduce((s, r) => s + r, 0) / returns.length
    : 0

  const variance = returns.length > 0
    ? returns.reduce((s, r) => s + Math.pow(r - meanReturn, 2), 0) / returns.length
    : 0
  const dailyVol = Math.sqrt(variance)
  const annualVol = dailyVol * Math.sqrt(252) * 100

  return { maxDrawdown: maxDd * 100, volatility: annualVol }
}

export function calcPortfolioMetrics(
  userId: number,
  holdingsList: (Holding & { current_price?: number })[],
  metricsList: HoldingMetrics[]
): PortfolioMetrics {
  if (metricsList.length === 0) {
    return {
      totalPortfolioValue: 0,
      totalPortfolioCost: 0,
      totalPortfolioPnL: 0,
      portfolioReturnRate: 0,
      totalDividendIncome: 0,
      dividendContribution: 0,
      holdingsCount: 0,
      realizedPnL: 0,
      unrealizedPnL: 0,
      bestPerformer: null,
      worstPerformer: null,
      allTimeHighWatermark: 0,
      currentConcentration: 0
    }
  }

  const totalPortfolioValue = metricsList.reduce((s, m) => s + m.currentValue, 0)
  const totalPortfolioCost = metricsList.reduce((s, m) => s + m.totalInvested, 0)
  const totalPortfolioPnL = metricsList.reduce((s, m) => s + m.totalPnL, 0)
  const totalDividendIncome = metricsList.reduce((s, m) => s + m.totalDividend, 0)
  const realizedPnL = metricsList.reduce((s, m) => s + m.realizedPnL, 0)
  const unrealizedPnL = metricsList.reduce((s, m) => s + m.unrealizedPnL, 0)

  const portfolioReturnRate = totalPortfolioCost > 0
    ? (totalPortfolioPnL / totalPortfolioCost) * 100
    : 0

  const dividendContribution = totalPortfolioPnL > 0
    ? (totalDividendIncome / totalPortfolioPnL) * 100
    : 0

  let bestPerformer: HoldingMetrics | null = null
  let worstPerformer: HoldingMetrics | null = null

  for (const m of metricsList) {
    if (!bestPerformer || m.returnRate > bestPerformer.returnRate) {
      bestPerformer = m
    }
    if (!worstPerformer || m.returnRate < worstPerformer.returnRate) {
      worstPerformer = m
    }
  }

  const allTimeHighWatermark = totalPortfolioCost + Math.max(0, totalPortfolioPnL)

  let concentration = 0
  if (totalPortfolioValue > 0) {
    const weights = metricsList.map(m => m.currentValue / totalPortfolioValue)
    concentration = weights.reduce((s, w) => s + w * w, 0)
  }

  return {
    totalPortfolioValue: round2(totalPortfolioValue),
    totalPortfolioCost: round2(totalPortfolioCost),
    totalPortfolioPnL: round2(totalPortfolioPnL),
    portfolioReturnRate: round2(portfolioReturnRate),
    totalDividendIncome: round2(totalDividendIncome),
    dividendContribution: round2(dividendContribution),
    holdingsCount: metricsList.length,
    realizedPnL: round2(realizedPnL),
    unrealizedPnL: round2(unrealizedPnL),
    bestPerformer: bestPerformer
      ? { code: bestPerformer.code, name: bestPerformer.name, returnRate: bestPerformer.returnRate }
      : null,
    worstPerformer: worstPerformer
      ? { code: worstPerformer.code, name: worstPerformer.name, returnRate: worstPerformer.returnRate }
      : null,
    allTimeHighWatermark: round2(allTimeHighWatermark),
    currentConcentration: round2(concentration * 100)
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function getHoldingMetricsById(holdingId: number): HoldingMetrics | null {
  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(holdingId) as any
  if (!holding) return null

  const transactions = db.prepare(
    'SELECT * FROM transactions WHERE holding_id = ? ORDER BY date ASC'
  ).all(holdingId) as any[]

  const quote = db.prepare('SELECT * FROM quotes WHERE code = ?').get(holding.code) as any

  return calcHoldingMetrics(
    holding as Holding,
    transactions.map(mapTx),
    quote ? mapQuote(quote) : null
  )
}

export function getPortfolioMetricsByUserId(userId: number): PortfolioMetrics {
  const holdings = db.prepare('SELECT * FROM holdings WHERE user_id = ?').all(userId) as any[]

  const metricsList: HoldingMetrics[] = holdings.map(h => {
    const transactions = db.prepare(
      'SELECT * FROM transactions WHERE holding_id = ? ORDER BY date ASC'
    ).all(h.id) as any[]
    const quote = db.prepare('SELECT * FROM quotes WHERE code = ?').get(h.code) as any
    return calcHoldingMetrics(
      h as Holding,
      transactions.map(mapTx),
      quote ? mapQuote(quote) : null
    )
  })

  return calcPortfolioMetrics(userId, holdings, metricsList)
}

function mapTx(tx: any): Transaction {
  return {
    id: tx.id,
    type: tx.type,
    date: tx.date,
    quantity: tx.quantity,
    price: tx.price,
    fee: tx.fee,
    per_share: tx.per_share,
    total: tx.total,
    nav: tx.nav
  }
}

function mapQuote(q: any): Quote {
  return {
    code: q.code,
    price: q.price,
    nav: q.nav,
    premium_rate: q.premium_rate
  }
}
