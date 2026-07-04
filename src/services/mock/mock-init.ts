// ============================================================
// Mock 数据初始化：生成丰富的测试数据
// 首次启动时自动填充，模拟真实用户使用场景
// ============================================================

import { getDB, persistDB, nextId } from './db'
import type { User, Holding, Transaction, DividendRecord, Quote } from '@/models/holding'

export function initMockData() {
  const db = getDB()
  if (db.holdings.length > 0) return // 已有数据，不重复初始化

  const now = new Date().toISOString()
  const userId = 1

  // 1. Mock 用户
  const user: User = {
    id: userId,
    wxOpenid: 'mock_openid_' + Date.now(),
    nickname: 'Vincent',
    avatarUrl: '',
    settings: {},
    createdAt: now
  }
  db.users.push(user)

  // 2. Mock 持仓
  const holdings: Holding[] = [
    { id: nextId('holding'), userId, code: '601398', name: '工商银行', type: 'stock', quantity: 2000, costPrice: 4.8, costMethod: 'avg', sortOrder: 0, createdAt: now },
    { id: nextId('holding'), userId, code: '513100', name: '纳指ETF', type: 'qdii_etf', quantity: 1000, costPrice: 2.1, costNav: 1.95, costMethod: 'avg', sortOrder: 1, createdAt: now },
    { id: nextId('holding'), userId, code: '600036', name: '招商银行', type: 'stock', quantity: 500, costPrice: 32.5, costMethod: 'avg', sortOrder: 2, createdAt: now },
    { id: nextId('holding'), userId, code: '510300', name: '沪深300ETF', type: 'etf', quantity: 2000, costPrice: 3.85, costMethod: 'avg', sortOrder: 3, createdAt: now },
    { id: nextId('holding'), userId, code: '601318', name: '中国平安', type: 'stock', quantity: 300, costPrice: 48.2, costMethod: 'avg', sortOrder: 4, createdAt: now },
    { id: nextId('holding'), userId, code: '512880', name: '证券ETF', type: 'etf', quantity: 1500, costPrice: 1.12, costMethod: 'avg', sortOrder: 5, createdAt: now },
    { id: nextId('holding'), userId, code: '600519', name: '贵州茅台', type: 'stock', quantity: 50, costPrice: 1680, costMethod: 'avg', sortOrder: 6, createdAt: now },
    { id: nextId('holding'), userId, code: '159920', name: '恒生ETF', type: 'etf', quantity: 800, costPrice: 1.25, costMethod: 'avg', sortOrder: 7, createdAt: now },
    { id: nextId('holding'), userId, code: '601166', name: '兴业银行', type: 'stock', quantity: 1000, costPrice: 16.8, costMethod: 'avg', sortOrder: 8, createdAt: now },
    { id: nextId('holding'), userId, code: '513500', name: '中概互联', type: 'qdii_etf', quantity: 2000, costPrice: 1.85, costNav: 1.78, costMethod: 'avg', sortOrder: 9, createdAt: now },
  ]
  db.holdings.push(...holdings)

  // 3. Mock 交易记录
  const transactions: Transaction[] = [
    { id: nextId('transaction'), userId, holdingId: 1, type: 'buy', date: '2025-06-15', quantity: 2000, price: 4.8, fee: 5, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 1, type: 'dividend', date: '2025-07-15', perShare: 0.293, total: 586, quantity: 2000, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 1, type: 'dividend', date: '2026-01-15', perShare: 0.143, total: 286, quantity: 2000, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 2, type: 'buy', date: '2025-08-10', quantity: 1000, price: 2.1, fee: 3, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 2, type: 'dividend', date: '2025-12-20', perShare: 0.38, total: 380, quantity: 1000, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 3, type: 'buy', date: '2025-09-01', quantity: 500, price: 32.5, fee: 5, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 4, type: 'buy', date: '2025-10-10', quantity: 2000, price: 3.85, fee: 3, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 5, type: 'buy', date: '2025-11-01', quantity: 300, price: 48.2, fee: 8, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 5, type: 'dividend', date: '2025-12-20', perShare: 2.0, total: 600, quantity: 300, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 6, type: 'buy', date: '2025-12-01', quantity: 1500, price: 1.12, fee: 2, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 7, type: 'buy', date: '2026-01-15', quantity: 50, price: 1680, fee: 50, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 7, type: 'dividend', date: '2026-06-20', perShare: 25.91, total: 1295.5, quantity: 50, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 8, type: 'buy', date: '2026-02-01', quantity: 800, price: 1.25, fee: 2, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 9, type: 'buy', date: '2026-03-01', quantity: 1000, price: 16.8, fee: 5, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 9, type: 'dividend', date: '2026-06-15', perShare: 0.91, total: 910, quantity: 1000, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 10, type: 'buy', date: '2026-04-01', quantity: 2000, price: 1.85, fee: 4, createdAt: now },
    { id: nextId('transaction'), userId, holdingId: 10, type: 'dividend', date: '2026-05-15', perShare: 0.12, total: 240, quantity: 2000, createdAt: now },
  ]
  db.transactions.push(...transactions)

  // 4. Mock 分红记录（从交易记录中提取）
  const dividends: DividendRecord[] = [
    { id: nextId('dividend'), userId, holdingId: 1, payDate: '2025-07-15', perShare: 0.293, total: 586, quantity: 2000, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 1, payDate: '2026-01-15', perShare: 0.143, total: 286, quantity: 2000, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 2, payDate: '2025-12-20', perShare: 0.38, total: 380, quantity: 1000, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 5, payDate: '2025-12-20', perShare: 2.0, total: 600, quantity: 300, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 7, payDate: '2026-06-20', perShare: 25.91, total: 1295.5, quantity: 50, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 9, payDate: '2026-06-15', perShare: 0.91, total: 910, quantity: 1000, reinvested: false, createdAt: now },
    { id: nextId('dividend'), userId, holdingId: 10, payDate: '2026-05-15', perShare: 0.12, total: 240, quantity: 2000, reinvested: false, createdAt: now },
  ]
  db.dividends.push(...dividends)

  // 5. Mock 行情数据
  const quotes: Quote[] = [
    { code: '601398', price: 5.42, changePercent: 1.12, updatedAt: now },
    { code: '513100', price: 2.21, changePercent: 0.45, nav: 2.025, premiumRate: 9.09, updatedAt: now },
    { code: '600036', price: 35.8, changePercent: -0.28, updatedAt: now },
    { code: '510300', price: 4.12, changePercent: 0.73, updatedAt: now },
    { code: '601318', price: 52.5, changePercent: -1.85, updatedAt: now },
    { code: '512880', price: 1.25, changePercent: 2.44, updatedAt: now },
    { code: '600519', price: 1750, changePercent: 3.21, updatedAt: now },
    { code: '159920', price: 1.32, changePercent: 1.54, updatedAt: now },
    { code: '601166', price: 18.2, changePercent: 0.88, updatedAt: now },
    { code: '513500', price: 1.98, changePercent: -0.50, updatedAt: now },
  ]
  db.quotes.push(...quotes)

  persistDB()
}
