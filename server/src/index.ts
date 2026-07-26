import express from 'express'
import cors from 'cors'
import authRouter from './routes/auth'
import holdingsRouter from './routes/holdings'
import transactionsRouter from './routes/transactions'
import quotesRouter from './routes/quotes'
import metricsRouter from './routes/metrics'
import searchRouter from './routes/search'
import { seed } from './seed'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRouter)
app.use('/api/holdings', holdingsRouter)
app.use('/api/transactions', transactionsRouter)
app.use('/api/quotes', quotesRouter)
app.use('/api', metricsRouter)
app.use('/api', searchRouter)

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() })
})

seed()

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
