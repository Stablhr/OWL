import { inRange } from './ledger.js'

export function budgetUsage(txs, budgets, range, noticeAt) {
  const fromGoal = new Map(txs.filter((tx) => tx.type === 'goal_out' && tx.pairId).map((tx) => [tx.pairId, tx.amount]))
  // shortcut: refunds of goal purchases lower the budget too, link refunds to purchases when users report it.
  const used = (tx) =>
    tx.type === 'expense' ? tx.amount - (fromGoal.get(tx.pairId) ?? 0) : tx.type === 'refund' ? -tx.amount : 0

  return budgets.map(({ id, limit }) => {
    const total = inRange(txs, range)
      .filter((tx) => id === 'overall' || tx.category === id)
      .reduce((sum, tx) => sum + used(tx), 0)
    const spent = Math.max(0, total)
    const percent = Math.floor((spent * 100) / limit)
    const level = spent >= limit ? 'over' : spent * 100 >= noticeAt * limit ? 'near' : 'ok'
    return { id, limit, spent, left: limit - spent, percent, level }
  })
}

export const homeBudget = (usage) =>
  usage.find((b) => b.id === 'overall') ??
  usage.reduce((a, b) => (!a || b.spent / b.limit > a.spent / a.limit ? b : a), null)
