import { expect, test } from 'vitest'
import { budgetUsage, homeBudget } from '../../src/money/budgets.js'
import { periodTotals } from '../../src/money/ledger.js'
import { tx } from '../tx.js'

const jan = { start: '2027-01-01', end: '2027-01-31' }
test('goal purchase shows in Out but not in the budget', () => {
  const txs = [tx('expense', 3000000, { category: 'shopping', date: '2027-01-05', pairId: 'p' }),
    tx('goal_out', 2500000, { goalId: 'g', date: '2027-01-05', pairId: 'p' })]
  expect(periodTotals(txs, jan)).toEqual({ income: 0, spent: 3000000, fromGoals: 2500000 })
  expect(budgetUsage(txs, [{ id: 'shopping', limit: 1000000 }], jan, 80)[0])
    .toMatchObject({ spent: 500000, left: 500000, percent: 50, level: 'ok' })
})
test('budget levels and refunds', () => {
  const at = (spent, refund = 0) => budgetUsage([tx('expense', spent, { category: 'food', date: '2027-01-05' }),
    ...(refund ? [tx('refund', refund, { category: 'food', date: '2027-01-06' })] : [])],
    [{ id: 'food', limit: 100000 }], jan, 80)[0]
  expect(at(79900).level).toBe('ok')
  expect(at(80000).level).toBe('near')
  expect(at(100000).level).toBe('over')
  expect(at(10000, 20000).spent).toBe(0)
})

test('the overall budget counts every category', () => {
  const txs = [tx('expense', 300, { category: 'food' }), tx('expense', 200, { category: 'bills' })]
  expect(budgetUsage(txs, [{ id: 'overall', limit: 1000 }], jan, 80)[0]).toMatchObject({ spent: 500, left: 500 })
})
test('Home shows the overall budget, else the tightest, else nothing', () => {
  const txs = [tx('expense', 900, { category: 'food' }), tx('expense', 100, { category: 'bills' })]
  const food = { id: 'food', limit: 1000 }
  const bills = { id: 'bills', limit: 1000 }
  const usage = (budgets) => budgetUsage(txs, budgets, jan, 80)
  expect(homeBudget(usage([food, { id: 'overall', limit: 5000 }])).id).toBe('overall')
  expect(homeBudget(usage([bills, food])).id).toBe('food')
  expect(homeBudget([])).toBeNull()
})

test('the notice level is the one the user chose', () => {
  const txs = [tx('expense', 60, { category: 'food' })]
  expect(budgetUsage(txs, [{ id: 'food', limit: 100 }], jan, 60)[0].level).toBe('near')
  expect(budgetUsage(txs, [{ id: 'food', limit: 100 }], jan, 61)[0].level).toBe('ok')
})
test('the tightest budget is judged by share, not size', () => {
  const txs = [tx('expense', 900, { category: 'food' }), tx('expense', 50, { category: 'bills' })]
  expect(homeBudget(budgetUsage(txs, [{ id: 'food', limit: 9000 }, { id: 'bills', limit: 100 }], jan, 80)).id).toBe('bills')
})
