import { Router } from 'express'
import db from '../db'
import { getRealtimeQuotes, getLocalQuotes } from '../services/market-data'

const router = Router()

router.get('/', async (req, res) => {
  const { codes, refresh } = req.query
  const forceRefresh = refresh === '1'

  if (codes) {
    const codeList = String(codes).split(',').map(c => c.trim()).filter(Boolean)

    if (forceRefresh) {
      try {
        const quotes = await getRealtimeQuotes(codeList)
        res.json(quotes.map(q => ({
          code: q.code,
          price: q.price,
          changePercent: q.changePercent,
          nav: undefined,
          premiumRate: undefined,
          updatedAt: q.updateTime
        })))
        return
      } catch {}
    }

    res.json(getLocalQuotes(codeList).map(q => ({
      code: q.code,
      price: q.price,
      changePercent: q.changePercent,
      nav: undefined,
      premiumRate: undefined,
      updatedAt: q.updateTime
    })))
    return
  }

  const allQuotes = db.prepare('SELECT * FROM quotes').all() as any[]
  res.json(allQuotes.map(q => ({
    code: q.code,
    price: q.price,
    changePercent: q.change_percent,
    nav: q.nav ?? undefined,
    premiumRate: q.premium_rate ?? undefined,
    updatedAt: q.updated_at
  })))
})

router.post('/refresh', async (_req, res) => {
  const quotes = db.prepare('SELECT * FROM quotes').all() as any[]
  const codes = quotes.map(q => q.code)

  if (codes.length > 0) {
    try {
      const realtime = await getRealtimeQuotes(codes)
      res.json(realtime.map(q => ({
        code: q.code,
        price: q.price,
        changePercent: q.changePercent,
        nav: undefined,
        premiumRate: undefined,
        updatedAt: q.updateTime
      })))
    } catch {
      const update = db.prepare(
        'UPDATE quotes SET price = ?, change_percent = ?, updated_at = datetime("now") WHERE code = ?'
      )
      for (const q of quotes) {
        const change = (Math.random() - 0.5) * 0.02
        const newPrice = Math.max(0.01, Number((q.price * (1 + change)).toFixed(3)))
        const newChange = Number((change * 100).toFixed(2))
        update.run(newPrice, newChange, q.code)
      }
    }
  }

  const updated = db.prepare('SELECT * FROM quotes').all() as any[]
  res.json(updated.map(q => ({
    code: q.code,
    price: q.price,
    changePercent: q.change_percent,
    nav: q.nav ?? undefined,
    premiumRate: q.premium_rate ?? undefined,
    updatedAt: q.updated_at
  })))
})

export default router
