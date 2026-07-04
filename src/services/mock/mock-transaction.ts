import { getDB, persistDB, nextId } from './db'
import type { Transaction } from '@/models/holding'

export async function getTransactionsByHolding(holdingId: number): Promise<Transaction[]> {
  return getDB().transactions
    .filter(t => t.holdingId === holdingId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export async function addTransaction(data: Omit<Transaction, 'id' | 'createdAt'>): Promise<Transaction> {
  const db = getDB()
  const tx: Transaction = {
    ...data,
    id: nextId('transaction'),
    createdAt: new Date().toISOString()
  }
  db.transactions.push(tx)

  // 自动更新持仓数量和成本价
  const holding = db.holdings.find(h => h.id === data.holdingId)
  if (holding) {
    if (data.type === 'buy' && data.quantity && data.price) {
      // 买入：加权平均成本 = (原总成本 + 新买入成本) / 新总数量
      const oldTotalCost = holding.quantity * holding.costPrice
      const newCost = data.quantity * data.price + (data.fee || 0)
      const newQuantity = holding.quantity + data.quantity
      holding.costPrice = newQuantity > 0 ? Number(((oldTotalCost + newCost) / newQuantity).toFixed(4)) : 0
      holding.quantity = newQuantity
      // 对于QDII ETF，同步更新加权平均净值
      if (holding.type === 'qdii_etf' && data.nav !== undefined) {
        const oldTotalNav = holding.quantity * (holding.costNav || 0)
        const newNavValue = data.quantity * data.nav
        holding.costNav = newQuantity > 0 ? Number(((oldTotalNav + newNavValue) / newQuantity).toFixed(4)) : 0
      }
    } else if (data.type === 'sell' && data.quantity && data.price) {
      // 卖出：减少数量，成本价不变（成本归因按平均法）
      holding.quantity = Math.max(0, holding.quantity - data.quantity)
    } else if (data.type === 'dividend_reinvest' && data.price) {
      // 分红复投：用分红金额买入，增加持仓
      const reinvestAmount = data.total || (data.perShare || 0) * (data.quantity || holding.quantity)
      const reinvestQuantity = data.price > 0 ? Math.floor(reinvestAmount / data.price) : 0
      if (reinvestQuantity > 0) {
        const oldTotalCost = holding.quantity * holding.costPrice
        const newQuantity = holding.quantity + reinvestQuantity
        holding.costPrice = newQuantity > 0 ? Number(((oldTotalCost + reinvestAmount) / newQuantity).toFixed(4)) : 0
        holding.quantity = newQuantity
      }
      tx.quantity = data.quantity || holding.quantity
      tx.total = data.total || reinvestAmount
    } else if (data.type === 'dividend') {
      // 分红到账：同步创建 dividends 记录
      if (data.holdingId && data.perShare && data.total) {
        db.dividends.push({
          id: nextId('dividend'),
          userId: data.userId,
          holdingId: data.holdingId,
          payDate: data.date,
          perShare: data.perShare,
          total: data.total,
          quantity: data.quantity || holding.quantity,
          reinvested: false,
          createdAt: new Date().toISOString()
        })
      }
    }
  }

  persistDB()
  return tx
}

export async function getDividendTransactions(startDate: string, endDate: string): Promise<Transaction[]> {
  return getDB().transactions
    .filter(t => t.type === 'dividend' && t.date >= startDate && t.date <= endDate)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export async function deleteTransaction(id: number): Promise<void> {
  const db = getDB()
  const tx = db.transactions.find(t => t.id === id)
  if (tx) {
    // 反向修正持仓数量和成本
    const holding = db.holdings.find(h => h.id === tx.holdingId)
    if (holding) {
      if (tx.type === 'buy' && tx.quantity && tx.price) {
        const removedCost = tx.quantity * tx.price + (tx.fee || 0)
        const newQuantity = Math.max(0, holding.quantity - tx.quantity)
        holding.costPrice = newQuantity > 0 ? Number(((holding.quantity * holding.costPrice - removedCost) / newQuantity).toFixed(4)) : 0
        holding.quantity = newQuantity
      } else if (tx.type === 'sell' && tx.quantity) {
        holding.quantity += tx.quantity
      }
    }
    // 同时删除对应的分红记录
    if (tx.type === 'dividend') {
      db.dividends = db.dividends.filter(d =>
        !(d.holdingId === tx.holdingId && d.payDate === tx.date && Math.abs(d.total - (tx.total || 0)) < 0.01)
      )
    }
    db.transactions = db.transactions.filter(t => t.id !== id)
  }
  persistDB()
}
