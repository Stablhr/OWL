import { expect, test } from 'vitest'
import { pointsByDay, totalPoints } from '../../src/forest/points.js'
import { DAY, at, bill, data, day, goal, made, tx } from './data.js'

const on = (tables, date = DAY) => pointsByDay(data(tables)).get(date) ?? 0
const pair = { pairId: 'p' }

test.each([
  ['an expense', { transactions: [tx('expense', 100)] }, 10],
  ['ten expenses', { transactions: Array.from({ length: 10 }, () => tx('expense', 100)) }, 10],
  ['income', { transactions: [tx('income', 100)] }, 10],
  ['a small amount to a goal', { transactions: [tx('goal_in', 1)] }, 20],
  ['a large amount to a goal', { transactions: [tx('goal_in', 999_999_999)] }, 20],
  ['nothing spent', { days: [day(DAY, { nothingSpent: true })] }, 10],
  ['a bill, only once', { transactions: [tx('expense', 100, { billId: 'b', billDueDate: DAY })] }, 15],
  ['a payday, only once', { transactions: [tx('income', 100, { paydayDate: DAY })], paydays: [{ id: DAY, status: 'received', ...made() }] }, 10],
  ['a payday that did not happen', { paydays: [{ id: DAY, status: 'missed', ...made() }] }, 10],
  ['a schedule change', { paydays: [{ id: DAY, status: 'schedule_changed', ...made() }] }, 0],
  ['a balance check', { transactions: [tx('balance_check', 0)] }, 10],
  ['a new goal, bill and budget together', { goals: [goal(made())], bills: [bill(made())], budgets: [{ id: 'food', limit: 1, ...made() }] }, 10],
  ['a backup', { settings: { lastExportAt: at(DAY) } }, 10],
  ['money put in and taken out again', { transactions: [tx('goal_in', 500), tx('goal_out', 500)] }, 0],
  ['money put in, then a purchase from a goal', { transactions: [tx('goal_in', 500), tx('goal_out', 500, pair), tx('expense', 500, pair)] }, 30],
])('%s', (_, tables, points) => expect(on(tables)).toBe(points))

test('everything in one day stops at 50', () => {
  const transactions = [tx('expense', 1), tx('goal_in', 1), tx('balance_check', 1), tx('expense', 1, { billId: 'b' })]
  expect(on({ transactions, goals: [goal(made())] })).toBe(50)
})

test('a backdated record counts on the day it was made', () => {
  const tables = { transactions: [tx('expense', 100, { date: '2027-01-03' })] }
  expect(on(tables)).toBe(10)
  expect(on(tables, '2027-01-03')).toBe(0)
})

test('setup earns nothing', () => {
  const settings = { setupDoneAt: at(DAY) }
  expect(on({ settings, transactions: [tx('balance_check', 100)] })).toBe(0)
  expect(on({ settings, transactions: [tx('balance_check', 100, { createdAt: at(DAY) + 1 })] })).toBe(10)
})

test('without a saved setup time, the first minute counts as setup', () => {
  const settings = { setupDoneAt: null, createdAt: at(DAY) }
  expect(on({ settings, transactions: [tx('expense', 1, { createdAt: at(DAY) + 59_000 })] })).toBe(0)
  expect(on({ settings, transactions: [tx('expense', 1, { createdAt: at(DAY) + 61_000 })] })).toBe(10)
})

test('finished days keep their points, today is worked out, later days are ignored', () => {
  const days = [day('2027-01-08', { points: 40 }), day('2027-01-09', { points: 15 }), day('2027-01-11', { points: 50 })]
  expect(totalPoints(data({ days, transactions: [tx('expense', 100)] }), DAY)).toEqual({ today: 10, total: 65 })
})
