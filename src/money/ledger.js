const sum = (txs, valueOf) => txs.reduce((total, tx) => total + valueOf(tx), 0)

const CASH = { income: 1, refund: 1, expense: -1 }
const GOAL = { goal_in: 1, goal_out: -1 }
const goalEffect = (tx) => (GOAL[tx.type] ?? 0) * tx.amount

export const latestCheck = (txs) =>
  txs.filter((tx) => tx.type === 'balance_check').reduce((a, b) => (!a || b.seq > a.seq ? b : a), null)

export function cashBalance(txs) {
  const check = latestCheck(txs)
  if (!check) return null
  return check.amount + sum(txs, (tx) => (tx.checkId === check.id ? (CASH[tx.type] ?? 0) * tx.amount : 0))
}

export const setAside = (txs) => sum(txs, goalEffect)

export const goalBalance = (txs, goalId) => sum(txs, (tx) => (tx.goalId === goalId ? goalEffect(tx) : 0))

export const defaultCheckId = (date, txs) =>
  latestCheck(txs.filter((tx) => tx.type === 'balance_check' && tx.date <= date))?.id ?? null

export const inRange = (txs, { start, end }) => txs.filter((tx) => tx.date >= start && tx.date <= end)

export function periodTotals(txs, range) {
  const totals = { income: 0, spent: 0, fromGoals: 0 }
  for (const tx of inRange(txs, range)) {
    if (tx.type === 'income') totals.income += tx.amount
    if (tx.type === 'expense') totals.spent += tx.amount
    if (tx.type === 'refund') totals.spent -= tx.amount
    if (tx.type === 'goal_out' && tx.pairId) totals.fromGoals += tx.amount
  }
  return totals
}

export const paidDueDates = (txs, billId) =>
  new Set(txs.filter((tx) => tx.billId === billId).map((tx) => tx.billDueDate))
