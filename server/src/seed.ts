import db from './db'

export function seed() {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }
  if (userCount.count > 0) return

  const now = new Date().toISOString()

  const insertUser = db.prepare(
    'INSERT INTO users (wx_openid, nickname, avatar_url, settings, created_at) VALUES (?, ?, ?, ?, ?)'
  )
  const userResult = insertUser.run('mock_openid_1', 'Vincent', '', '{}', now)
  const userId = userResult.lastInsertRowid

  const holdings = [
    { code: '601398', name: '工商银行', type: 'stock', quantity: 2000, costPrice: 4.8, costNav: null, costMethod: 'avg', sortOrder: 0 },
    { code: '513100', name: '纳指ETF', type: 'qdii_etf', quantity: 1000, costPrice: 2.1, costNav: 1.95, costMethod: 'avg', sortOrder: 1 },
    { code: '600036', name: '招商银行', type: 'stock', quantity: 500, costPrice: 32.5, costNav: null, costMethod: 'avg', sortOrder: 2 },
    { code: '510300', name: '沪深300ETF', type: 'etf', quantity: 2000, costPrice: 3.85, costNav: null, costMethod: 'avg', sortOrder: 3 },
    { code: '601318', name: '中国平安', type: 'stock', quantity: 300, costPrice: 48.2, costNav: null, costMethod: 'avg', sortOrder: 4 },
    { code: '512880', name: '证券ETF', type: 'etf', quantity: 1500, costPrice: 1.12, costNav: null, costMethod: 'avg', sortOrder: 5 },
    { code: '600519', name: '贵州茅台', type: 'stock', quantity: 50, costPrice: 1680, costNav: null, costMethod: 'avg', sortOrder: 6 },
    { code: '159920', name: '恒生ETF', type: 'etf', quantity: 800, costPrice: 1.25, costNav: null, costMethod: 'avg', sortOrder: 7 },
    { code: '601166', name: '兴业银行', type: 'stock', quantity: 1000, costPrice: 16.8, costNav: null, costMethod: 'avg', sortOrder: 8 },
    { code: '513500', name: '中概互联', type: 'qdii_etf', quantity: 2000, costPrice: 1.85, costNav: 1.78, costMethod: 'avg', sortOrder: 9 },
  ]

  const insertHolding = db.prepare(
    `INSERT INTO holdings (user_id, code, name, type, quantity, cost_price, cost_nav, cost_method, sort_order, baseline_quantity, baseline_cost_price, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )

  for (const h of holdings) {
    insertHolding.run(userId, h.code, h.name, h.type, h.quantity, h.costPrice, h.costNav, h.costMethod, h.sortOrder, h.quantity, h.costPrice, now)
  }

  const insertTx = db.prepare(
    `INSERT INTO transactions (user_id, holding_id, type, date, quantity, price, fee, per_share, total, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )

  const txs = [
    { holdingId: 1, type: 'buy', date: '2025-06-15', quantity: 2000, price: 4.8, fee: 5, perShare: null, total: null, note: null },
    { holdingId: 1, type: 'dividend', date: '2025-07-15', quantity: 2000, price: null, fee: null, perShare: 0.293, total: 586, note: null },
    { holdingId: 1, type: 'dividend', date: '2026-01-15', quantity: 2000, price: null, fee: null, perShare: 0.143, total: 286, note: null },
    { holdingId: 2, type: 'buy', date: '2025-08-10', quantity: 1000, price: 2.1, fee: 3, perShare: null, total: null, note: null },
    { holdingId: 2, type: 'dividend', date: '2025-12-20', quantity: 1000, price: null, fee: null, perShare: 0.38, total: 380, note: null },
    { holdingId: 3, type: 'buy', date: '2025-09-01', quantity: 500, price: 32.5, fee: 5, perShare: null, total: null, note: null },
    { holdingId: 4, type: 'buy', date: '2025-10-10', quantity: 2000, price: 3.85, fee: 3, perShare: null, total: null, note: null },
    { holdingId: 5, type: 'buy', date: '2025-11-01', quantity: 300, price: 48.2, fee: 8, perShare: null, total: null, note: null },
    { holdingId: 5, type: 'dividend', date: '2025-12-20', quantity: 300, price: null, fee: null, perShare: 2.0, total: 600, note: null },
    { holdingId: 6, type: 'buy', date: '2025-12-01', quantity: 1500, price: 1.12, fee: 2, perShare: null, total: null, note: null },
    { holdingId: 7, type: 'buy', date: '2026-01-15', quantity: 50, price: 1680, fee: 50, perShare: null, total: null, note: null },
    { holdingId: 7, type: 'dividend', date: '2026-06-20', quantity: 50, price: null, fee: null, perShare: 25.91, total: 1295.5, note: null },
    { holdingId: 8, type: 'buy', date: '2026-02-01', quantity: 800, price: 1.25, fee: 2, perShare: null, total: null, note: null },
    { holdingId: 9, type: 'buy', date: '2026-03-01', quantity: 1000, price: 16.8, fee: 5, perShare: null, total: null, note: null },
    { holdingId: 9, type: 'dividend', date: '2026-06-15', quantity: 1000, price: null, fee: null, perShare: 0.91, total: 910, note: null },
    { holdingId: 10, type: 'buy', date: '2026-04-01', quantity: 2000, price: 1.85, fee: 4, perShare: null, total: null, note: null },
    { holdingId: 10, type: 'dividend', date: '2026-05-15', quantity: 2000, price: null, fee: null, perShare: 0.12, total: 240, note: null },
  ]

  for (const tx of txs) {
    insertTx.run(userId, tx.holdingId, tx.type, tx.date, tx.quantity, tx.price, tx.fee, tx.perShare, tx.total, tx.note, now)
  }

  const quotes = [
    { code: '601398', price: 5.42, changePercent: 1.12, nav: null, premiumRate: null },
    { code: '513100', price: 2.21, changePercent: 0.45, nav: 2.025, premiumRate: 9.09 },
    { code: '600036', price: 35.8, changePercent: -0.28, nav: null, premiumRate: null },
    { code: '510300', price: 4.12, changePercent: 0.73, nav: null, premiumRate: null },
    { code: '601318', price: 52.5, changePercent: -1.85, nav: null, premiumRate: null },
    { code: '512880', price: 1.25, changePercent: 2.44, nav: null, premiumRate: null },
    { code: '600519', price: 1750, changePercent: 3.21, nav: null, premiumRate: null },
    { code: '159920', price: 1.32, changePercent: 1.54, nav: null, premiumRate: null },
    { code: '601166', price: 18.2, changePercent: 0.88, nav: null, premiumRate: null },
    { code: '513500', price: 1.98, changePercent: -0.50, nav: null, premiumRate: null },
  ]

  const insertQuote = db.prepare(
    'INSERT INTO quotes (code, price, change_percent, nav, premium_rate, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  )
  for (const q of quotes) {
    insertQuote.run(q.code, q.price, q.changePercent, q.nav, q.premiumRate, now)
  }

  console.log('Seed data inserted successfully')
}
