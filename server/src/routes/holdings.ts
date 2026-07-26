import { Router } from 'express'
import db from '../db'
import { z } from 'zod'

const router = Router()

const holdingSchema = z.object({
  userId: z.number(),
  code: z.string(),
  name: z.string(),
  type: z.enum(['stock', 'etf', 'qdii_etf', 'fund']),
  quantity: z.number().positive(),
  costPrice: z.number().positive(),
  costNav: z.number().positive().optional().nullable(),
  costMethod: z.enum(['avg', 'fifo']).default('avg'),
  sortOrder: z.number().default(0)
})

router.get('/', (req, res) => {
  const userId = Number(req.query.userId) || 1
  const holdings = db.prepare('SELECT * FROM holdings WHERE user_id = ? ORDER BY sort_order').all(userId) as any[]
  res.json(holdings.map(mapHolding))
})

router.get('/:id', (req, res) => {
  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(req.params.id) as any
  if (!holding) {
    res.status(404).json({ error: 'Holding not found' })
    return
  }
  res.json(mapHolding(holding))
})

router.post('/', (req, res) => {
  const result = holdingSchema.safeParse(req.body)
  if (!result.success) {
    res.status(400).json({ error: result.error.message })
    return
  }

  const d = result.data
  const info = db.prepare(
    `INSERT INTO holdings (user_id, code, name, type, quantity, cost_price, cost_nav, cost_method, sort_order, baseline_quantity, baseline_cost_price)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(d.userId, d.code, d.name, d.type, d.quantity, d.costPrice, d.costNav ?? null, d.costMethod, d.sortOrder, d.quantity, d.costPrice)

  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(info.lastInsertRowid)
  res.status(201).json(mapHolding(holding as any))
})

router.put('/:id', (req, res) => {
  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(req.params.id) as any
  if (!holding) {
    res.status(404).json({ error: 'Holding not found' })
    return
  }

  const d = req.body
  const fields: string[] = []
  const values: any[] = []

  if (d.code !== undefined) { fields.push('code = ?'); values.push(d.code) }
  if (d.name !== undefined) { fields.push('name = ?'); values.push(d.name) }
  if (d.type !== undefined) { fields.push('type = ?'); values.push(d.type) }
  if (d.quantity !== undefined) { fields.push('quantity = ?'); values.push(d.quantity) }
  if (d.costPrice !== undefined) { fields.push('cost_price = ?'); values.push(d.costPrice) }
  if (d.costNav !== undefined) { fields.push('cost_nav = ?'); values.push(d.costNav) }
  if (d.costMethod !== undefined) { fields.push('cost_method = ?'); values.push(d.costMethod) }
  if (d.sortOrder !== undefined) { fields.push('sort_order = ?'); values.push(d.sortOrder) }

  if (fields.length === 0) {
    res.json(mapHolding(holding))
    return
  }

  values.push(req.params.id)
  db.prepare(`UPDATE holdings SET ${fields.join(', ')} WHERE id = ?`).run(...values)

  const updated = db.prepare('SELECT * FROM holdings WHERE id = ?').get(req.params.id)
  res.json(mapHolding(updated as any))
})

router.delete('/:id', (req, res) => {
  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(req.params.id) as any
  if (!holding) {
    res.status(404).json({ error: 'Holding not found' })
    return
  }

  db.prepare('DELETE FROM transactions WHERE holding_id = ?').run(req.params.id)
  db.prepare('DELETE FROM holdings WHERE id = ?').run(req.params.id)

  res.json({ success: true })
})

function mapHolding(h: any) {
  return {
    id: h.id,
    userId: h.user_id,
    code: h.code,
    name: h.name,
    type: h.type,
    quantity: h.quantity,
    costPrice: h.cost_price,
    costNav: h.cost_nav ?? undefined,
    costMethod: h.cost_method,
    sortOrder: h.sort_order,
    baselineQuantity: h.baseline_quantity,
    baselineCostPrice: h.baseline_cost_price,
    createdAt: h.created_at
  }
}

export default router
