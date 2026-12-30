import { expect, test } from 'vitest'
import { cashBalance, defaultCheckId, goalBalance, periodTotals, setAside } from '../../src/money/ledger.js'
import { tx } from '../tx.js'

const c1 = tx('balance_check', 500000, { id: 'c1', seq: 1, date: '2026-12-30' })
const c2 = tx('balance_check', 400000, { id: 'c2', seq: 2, date: '2027-01-10' })

test('no check means no balance', () => expect(cashBalance([tx('expense', 50000)])).toBeNull())
test('expense logged before the first check is already included', () =>
  expect(cashBalance([tx('expense', 50000, { checkId: null }), c1])).toBe(500000))
test('income, refund and expense move cash; goals do not', () =>
  expect(cashBalance([c1, tx('income', 100000, { checkId: 'c1' }), tx('refund', 5000, { checkId: 'c1' }),
    tx('expense', 30000, { checkId: 'c1' }), tx('goal_in', 200000, { goalId: 'g' })])).toBe(575000))
test('a new check includes everything before it', () =>
  expect(cashBalance([c1, tx('expense', 30000, { checkId: 'c1' }), c2])).toBe(400000))
test('default check follows the date', () => {
  expect(defaultCheckId('2026-12-29', [c1, c2])).toBeNull()
  expect(defaultCheckId('2027-01-09', [c1, c2])).toBe('c1')
  expect(defaultCheckId('2027-01-10', [c1, c2])).toBe('c2')
})

const jan = { start: '2027-01-01', end: '2027-01-31' }

test('totals subtract refunds, skip other dates and ignore balance checks', () =>
  expect(periodTotals([c2, tx('income', 100), tx('expense', 80), tx('refund', 30), tx('expense', 999, { date: '2027-02-01' })], jan))
    .toEqual({ income: 100, spent: 50, fromGoals: 0 }))
test('money moved back from a goal is not a purchase', () =>
  expect(periodTotals([tx('goal_out', 500, { goalId: 'g' })], jan).fromGoals).toBe(0))
test('goal balances', () => {
  const txs = [tx('goal_in', 500, { goalId: 'g' }), tx('goal_out', 200, { goalId: 'g' }), tx('goal_in', 50, { goalId: 'h' })]
  expect(goalBalance(txs, 'g')).toBe(300)
  expect(setAside(txs)).toBe(350)
})
