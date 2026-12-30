import { expect, test } from 'vitest'
import { safeToSpend } from '../../src/money/safeToSpend.js'
import { tx } from '../tx.js'

const twice = { kind: 'twice_monthly', anchor: '2026-12-15', days: [15, 30], until: null }

// The design's example: P12,000 cash, P3,000 for goals, a P4,500 bill, paid on the 15th and 30th.
function state({ cash = 1200000, billDue = '2027-01-10', today = '2027-01-06', paySchedules = [twice] } = {}) {
  return {
    transactions: [
      ...(cash === null ? [] : [tx('balance_check', cash, { id: 'c1', seq: 1, date: '2027-01-01' })]),
      tx('goal_in', 300000, { goalId: 'g' }),
    ],
    bills: [{
      id: 'b', name: 'Internet', amount: 450000, category: 'bills', skipped: [], stoppedOn: null,
      schedules: [{ kind: 'once', anchor: billDue, until: null }],
    }],
    paydays: [{ id: '2026-12-15', status: 'received' }, { id: '2026-12-30', status: 'received' }],
    settings: { currency: 'PHP', paySchedules },
    today,
  }
}

test('matches the design example', () => expect(safeToSpend(state())).toMatchObject({
  amount: 450000, perDay: 50000, days: 9, start: '2027-01-06', end: '2027-01-14', basis: 'payday' }))
test('ignores a bill due on payday', () => expect(safeToSpend(state({ billDue: '2027-01-15' })).amount).toBe(900000))
test('counts an overdue bill', () => expect(safeToSpend(state({ billDue: '2027-01-02' })).amount).toBe(450000))
test('unanswered payday today adds nothing and looks to the next one', () =>
  expect(safeToSpend(state({ today: '2027-01-15' }))).toMatchObject({ end: '2027-01-29', amount: 450000 }))
test('no payday uses 30 days', () =>
  expect(safeToSpend(state({ paySchedules: [] }))).toMatchObject({ days: 30, end: '2027-02-04', basis: 'thirty_days' }))
test('per day rounds down to a whole peso', () =>
  expect(safeToSpend(state({ cash: 1200100 })).perDay).toBe(50000))
test('short has no daily amount', () =>
  expect(safeToSpend(state({ cash: 670000 }))).toMatchObject({ amount: -80000, perDay: null }))
test('no balance yet', () => expect(safeToSpend(state({ cash: null }))).toBeNull())

test('lists what was subtracted', () =>
  expect(safeToSpend(state())).toMatchObject({
    cash: 1200000, setAside: 300000,
    bills: [{ billId: 'b', name: 'Internet', dueDate: '2027-01-10', amount: 450000 }],
  }))
test('a paid bill is no longer subtracted', () => {
  const s = state()
  s.transactions.push(tx('expense', 460000, { checkId: 'c1', billId: 'b', billDueDate: '2027-01-10' }))
  expect(safeToSpend(s)).toMatchObject({ amount: 440000, bills: [] })
})
test('a payday confirmed early moves the window to the next one', () => {
  const s = state({ today: '2027-01-13' })
  s.paydays.push({ id: '2027-01-15', status: 'received' })
  expect(safeToSpend(s).end).toBe('2027-01-29')
})
