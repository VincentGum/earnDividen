import { Router } from 'express'
import { searchStocks, getRealtimeQuotes, getFundNav, getLocalQuotes, saveStockInfo } from '../services/market-data'

const router = Router()

router.get('/stocks', async (req, res) => {
  const keyword = String(req.query.keyword || '').trim()
  if (!keyword) {
    res.json([])
    return
  }

  try {
    const results = await searchStocks(keyword)
    for (const r of results) {
      saveStockInfo(r.code, r.name, r.type)
    }
    res.json(results)
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

router.get('/stocks/:code', (req, res) => {
  const info = db.prepare('SELECT * FROM stock_info WHERE code = ?').get(req.params.code) as any
  if (!info) {
    res.status(404).json({ error: 'Stock not found' })
    return
  }
  res.json({
    code: info.code,
    name: info.name,
    type: info.type,
    exchange: info.exchange,
    industry: info.industry
  })
})

router.get('/stocks/:code/quote', async (req, res) => {
  const code = req.params.code
  const forceRefresh = req.query.refresh === '1'

  if (forceRefresh) {
    try {
      const quotes = await getRealtimeQuotes([code])
      if (quotes.length > 0) {
        res.json(quotes[0])
        return
      }
    } catch {}
  }

  const local = getLocalQuotes([code])
  if (local.length > 0) {
    res.json(local[0])
    return
  }

  res.status(404).json({ error: 'Quote not available' })
})

router.get('/stocks/:code/fund-nav', async (req, res) => {
  const code = req.params.code
  try {
    const nav = await getFundNav(code)
    if (nav) {
      res.json(nav)
    } else {
      res.status(404).json({ error: 'Fund NAV not available' })
    }
  } catch (e: any) {
    res.status(500).json({ error: e.message })
  }
})

import db from '../db'

export default router
