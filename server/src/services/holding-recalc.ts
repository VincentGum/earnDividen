import db from '../db'

export function recalcHoldingFromTransactions(holdingId: number) {
  const holding = db.prepare('SELECT * FROM holdings WHERE id = ?').get(holdingId) as any
  if (!holding) return

  const transactions = db.prepare(
    'SELECT * FROM transactions WHERE holding_id = ? ORDER BY date ASC, id ASC'
  ).all(holdingId) as any[]

  // Use baseline_quantity as the starting point (set when holding was created)
  // This ensures that deleting all transactions restores the holding to its initial state
  const baselineQty = Number(holding.baseline_quantity) || 0
  const baselineCostPrice = Number(holding.baseline_cost_price) || 0

  let txDeltaQty = 0
  let txTotalCost = 0
  let txTotalBuyQty = 0

  for (const tx of transactions) {
    if (tx.type === 'buy') {
      const qty = Number(tx.quantity) || 0
      const price = Number(tx.price) || 0
      const fee = Number(tx.fee) || 0
      txDeltaQty += qty
      txTotalCost += qty * price + fee
      txTotalBuyQty += qty
    } else if (tx.type === 'sell') {
      const qty = Number(tx.quantity) || 0
      txDeltaQty -= qty
    } else if (tx.type === 'dividend_reinvest') {
      const qty = Number(tx.quantity) || 0
      const price = Number(tx.price) || 0
      const fee = Number(tx.fee) || 0
      txDeltaQty += qty
      txTotalCost += qty * price + fee
      txTotalBuyQty += qty
    }
  }

  const finalQty = baselineQty + txDeltaQty
  const baselineCost = baselineQty * baselineCostPrice
  const totalCost = baselineCost + txTotalCost
  const totalBuyQty = baselineQty + txTotalBuyQty
  const avgCostPrice = totalBuyQty > 0 ? totalCost / totalBuyQty : 0
  const costNav = holding.cost_nav

  const result = db.prepare(
    'UPDATE holdings SET quantity = ?, cost_price = ?, cost_nav = ? WHERE id = ?'
  ).run(finalQty, avgCostPrice, costNav, holdingId)

  console.log(
    `[recalc] holding#${holdingId}: baseline=${baselineQty}(@¥${baselineCostPrice.toFixed(4)}), ` +
    `txDelta=${txDeltaQty}, txBuy=${txTotalBuyQty} → ` +
    `finalQty=${finalQty}, avgCost=${avgCostPrice.toFixed(4)}, updated=${result.changes}`
  )
}