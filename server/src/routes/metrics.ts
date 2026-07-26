import { Router } from 'express'
import { getHoldingMetricsById, getPortfolioMetricsByUserId } from '../services/metrics'

const router = Router()

router.get('/holdings/:id/metrics', (req, res) => {
  const metrics = getHoldingMetricsById(Number(req.params.id))
  if (!metrics) {
    res.status(404).json({ error: 'Holding not found' })
    return
  }
  res.json(metrics)
})

router.get('/portfolio/metrics', (req, res) => {
  const userId = Number(req.query.userId) || 1
  const metrics = getPortfolioMetricsByUserId(userId)
  res.json(metrics)
})

export default router
