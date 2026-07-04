import type { Holding, Quote, ReturnBreakdown, Transaction } from '@/models/holding'

export function calcReturnBreakdown(holding: Holding, quote: Quote, transactions: Transaction[]): ReturnBreakdown {
  const totalCost = holding.quantity * holding.costPrice
  const totalDividend = transactions
    .filter(t => t.type === 'dividend' || t.type === 'dividend_reinvest')
    .reduce((s, t) => s + (t.total || 0), 0)
  const currentValue = holding.quantity * quote.price

  // 分红收益：已收分红总额 / 总成本
  const dividendReturn = {
    amount: totalDividend,
    percent: totalCost > 0 ? (totalDividend / totalCost) * 100 : 0
  }

  // 溢价收益（QDII专属）：买入时到现在的溢价率变化带来的收益
  let premiumReturn = { amount: 0, percent: 0 }
  if (holding.type === 'qdii_etf' && quote.nav && holding.costNav) {
    // 当前溢价率对应金额 - 买入时溢价率对应金额
    const currentPremiumPct = (quote.price - quote.nav) / quote.nav
    const costPremiumPct = (holding.costPrice - holding.costNav) / holding.costNav
    premiumReturn = {
      amount: holding.quantity * holding.costNav * (currentPremiumPct - costPremiumPct),
      percent: totalCost > 0 ? ((currentPremiumPct - costPremiumPct) * holding.costNav * holding.quantity / totalCost) * 100 : 0
    }
  }

  // 价差收益：(现价 - 成本价) × 数量（扣除溢价部分避免重复计算）
  const priceReturn = {
    amount: currentValue - totalCost,
    percent: totalCost > 0 ? ((currentValue - totalCost) / totalCost) * 100 : 0
  }

  // 总收益 = 分红 + 价差（溢价已包含在价差中，单独展示但不重复相加）
  const totalAmount = dividendReturn.amount + priceReturn.amount
  const totalReturn = {
    amount: totalAmount,
    percent: totalCost > 0 ? (totalAmount / totalCost) * 100 : 0
  }

  // 简版复利预估：基于年化分红率 + 复投假设
  // 年化分红率 = 总分红 / 总成本 / 持有年数
  const holdingYears = calcHoldingYears(transactions)
  const annualDividendRate = holdingYears > 0 ? (totalDividend / totalCost) / holdingYears : 0
  const compoundEstimate = {
    year5: calcCompoundWithReinvest(totalCost, annualDividendRate, quote.price, 5),
    year10: calcCompoundWithReinvest(totalCost, annualDividendRate, quote.price, 10)
  }

  return { dividendReturn, premiumReturn, priceReturn, totalReturn, compoundEstimate }
}

function calcHoldingYears(transactions: Transaction[]): number {
  const buyTxs = transactions.filter(t => t.type === 'buy').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  if (buyTxs.length === 0) return 1
  const firstBuy = new Date(buyTxs[0].date)
  const now = new Date()
  const days = (now.getTime() - firstBuy.getTime()) / (1000 * 60 * 60 * 24)
  return Math.max(days / 365, 0.1) // 至少0.1年，避免除零
}

// 复投复利：每年分红 → 按当前价格买入更多份额 → 更多分红
function calcCompoundWithReinvest(principal: number, annualRate: number, currentPrice: number, years: number): number {
  if (currentPrice <= 0 || annualRate <= 0) return principal
  let shares = principal / currentPrice
  let totalValue = principal
  for (let i = 0; i < years; i++) {
    const dividend = totalValue * annualRate
    const newShares = dividend / currentPrice
    shares += newShares
    totalValue = shares * currentPrice
  }
  return totalValue
}

export function calcCompound(principal: number, annualRate: number, years: number): number {
  return principal * Math.pow(1 + annualRate, years)
}

export function formatPercent(value: number): string {
  return value.toFixed(2) + '%'
}

export function formatMoney(value: number): string {
  const absValue = Math.abs(value)
  const formatted = absValue.toLocaleString('zh-CN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  return (value < 0 ? '-' : '') + '¥' + formatted
}

export function formatMoneyDecimal(value: number): string {
  const absValue = Math.abs(value)
  const formatted = absValue.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (value < 0 ? '-' : '') + '¥' + formatted
}
