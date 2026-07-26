import { Router } from 'express'
import db from '../db'
import { recalcHoldingFromTransactions } from '../services/holding-recalc'

const router = Router()

router.get('/holding/:holdingId', (req, res) => {
  const transactions = db.prepare(
    'SELECT * FROM transactions WHERE holding_id = ? ORDER BY date DESC'
  ).all(req.params.holdingId) as any[]
  res.json(transactions.map(mapTransaction))
})

router.get('/dividends', (req, res) => {
  const { startDate, endDate } = req.query
  let sql = "SELECT * FROM transactions WHERE type = 'dividend'"
  const params: any[] = []

  if (startDate) {
    sql += ' AND date >= ?'
    params.push(startDate)
  }
  if (endDate) {
    sql += ' AND date <= ?'
    params.push(endDate)
  }

  sql += ' ORDER BY date DESC'

  const stmt = db.prepare(sql)
  const transactions = params.length > 0 ? stmt.all(...params) : stmt.all()
  res.json((transactions as any[]).map(mapTransaction))
})

router.post('/', (req, res) => {
  const { userId, holdingId, type, date, quantity, price, fee, perShare, total, note, nav } = req.body

  if (!userId || !holdingId || !type || !date) {
    res.status(400).json({ error: 'Missing required fields: userId, holdingId, type, date' })
    return
  }

  if (!['buy', 'sell', 'dividend', 'dividend_reinvest'].includes(type)) {
    res.status(400).json({ error: 'Invalid transaction type' })
    return
  }

  const result = db.prepare(
    `INSERT INTO transactions (user_id, holding_id, type, date, quantity, price, fee, per_share, total, note, nav)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId, holdingId, type, date,
    quantity ?? null,
    price ?? null,
    fee ?? 0,
    perShare ?? null,
    total ?? null,
    note ?? null,
    nav ?? null
  )

  recalcHoldingFromTransactions(holdingId)

  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json(mapTransaction(tx as any))
})

router.put('/:id', (req, res) => {
  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as any
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found' })
    return
  }

  const d = req.body
  const fields: string[] = []
  const values: any[] = []

  if (d.type !== undefined) {
    if (!['buy', 'sell', 'dividend', 'dividend_reinvest'].includes(d.type)) {
      res.status(400).json({ error: 'Invalid transaction type' })
      return
    }
    fields.push('type = ?'); values.push(d.type)
  }
  if (d.date !== undefined) { fields.push('date = ?'); values.push(d.date) }
  if (d.quantity !== undefined) { fields.push('quantity = ?'); values.push(d.quantity) }
  if (d.price !== undefined) { fields.push('price = ?'); values.push(d.price) }
  if (d.fee !== undefined) { fields.push('fee = ?'); values.push(d.fee) }
  if (d.perShare !== undefined) { fields.push('per_share = ?'); values.push(d.perShare) }
  if (d.total !== undefined) { fields.push('total = ?'); values.push(d.total) }
  if (d.note !== undefined) { fields.push('note = ?'); values.push(d.note) }
  if (d.nav !== undefined) { fields.push('nav = ?'); values.push(d.nav) }

  if (fields.length === 0) {
    res.json(mapTransaction(tx))
    return
  }

  values.push(req.params.id)
  db.prepare(`UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`).run(...values)

  recalcHoldingFromTransactions(tx.holding_id)

  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id)
  res.json(mapTransaction(updated as any))
})

router.delete('/:id', (req, res) => {
  const tx = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as any
  if (!tx) {
    res.status(404).json({ error: 'Transaction not found' })
    return
  }

  db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id)

  recalcHoldingFromTransactions(tx.holding_id)

  res.json({ success: true })
})

function mapTransaction(tx: any) {
  return {
    id: tx.id,
    userId: tx.user_id,
    holdingId: tx.holding_id,
    type: tx.type,
    date: tx.date,
    quantity: tx.quantity ?? undefined,
    price: tx.price ?? undefined,
    fee: tx.fee ?? undefined,
    perShare: tx.per_share ?? undefined,
    total: tx.total ?? undefined,
    note: tx.note ?? undefined,
    nav: tx.nav ?? undefined,
    createdAt: tx.created_at
  }
}

export default router
