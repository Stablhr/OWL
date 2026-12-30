import { beforeEach, expect, test } from 'vitest'
import { db } from '../../src/data/db.js'
import {
  changePaySchedule, confirmPayday, missPayday, paydayForIncome, snoozePayday,
} from '../../src/data/paydays.js'
import { getSettings, saveSettings } from '../../src/data/settings.js'
import { addBalanceCheck, deleteTransaction, undoDelete } from '../../src/data/transactions.js'
import { nextPayday } from '../../src/money/schedule.js'
import { cash, rows, TODAY } from './setup.js'

const twice = { kind: 'twice_monthly', anchor: '2026-12-15', days: [15, 30], until: null }
const monthly = (anchor, day) => ({ kind: 'monthly', anchor, days: [day], until: null })
const salary = (paydayDate) => confirmPayday({ paydayDate, amount: 1500000, date: TODAY })

beforeEach(async () => {
  await saveSettings({ paySchedules: [twice] })
  await addBalanceCheck({ amount: 100000 })
})

test('confirming records salary income on that payday', async () => {
  await salary('2026-12-30')
  expect(await cash()).toBe(1600000)
  expect((await rows()).find((r) => r.type === 'income')).toMatchObject({ category: 'salary', paydayDate: '2026-12-30' })
})

test('confirming twice at once records one salary', async () => {
  const results = await Promise.allSettled([salary('2026-12-30'), salary('2026-12-30')])
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
  expect(results.find((r) => r.reason).reason.code).toBe('payday_closed')
  expect(await cash()).toBe(1600000)
})

test('income matches the oldest unanswered payday, else one up to 7 days away', async () => {
  expect(await paydayForIncome(TODAY)).toBe('2026-12-15')
  await missPayday('2026-12-15')
  await salary('2026-12-30')
  expect(await paydayForIncome('2027-01-08')).toBe('2027-01-15')
  expect(await paydayForIncome('2027-01-07')).toBeNull()
})

test('deleting salary reopens its payday, and undo closes it again', async () => {
  await missPayday('2026-12-15')
  const undo = await deleteTransaction(await salary('2026-12-30'))
  expect(await paydayForIncome(TODAY)).toBe('2026-12-30')
  await undoDelete(undo)
  expect(await db.paydays.get('2026-12-30')).toMatchObject({ status: 'received' })
})

test('undo is refused when that payday was confirmed again', async () => {
  const undo = await deleteTransaction(await salary('2026-12-30'))
  await salary('2026-12-30')
  await expect(undoDelete(undo)).rejects.toThrow('changed_since')
  expect(await cash()).toBe(1600000)
})

test('not yet is remembered for today', async () => {
  await snoozePayday(TODAY)
  expect((await getSettings()).paydaySnoozedOn).toBe(TODAY)
})

test('changing pay schedule closes unanswered dates and keeps received ones', async () => {
  await salary('2026-12-15')
  await changePaySchedule(monthly('2027-01-28', 28), TODAY)
  expect(await db.paydays.toArray()).toMatchObject([
    { id: '2026-12-15', status: 'received' },
    { id: '2026-12-30', status: 'schedule_changed' },
  ])
  expect(nextPayday((await getSettings()).paySchedules, new Set(), TODAY)).toBe('2027-01-28')
})

test('a new schedule can start today and still asks about today', async () => {
  await changePaySchedule(monthly(TODAY, 10), TODAY)
  expect(await paydayForIncome(TODAY)).toBe(TODAY)
})

test('a new schedule cannot start in the past or on a settled payday', async () => {
  await expect(changePaySchedule(monthly('2027-01-09', 9), TODAY)).rejects.toThrow('past_date')
  await salary('2027-01-15')
  await expect(changePaySchedule(monthly('2027-01-15', 15), TODAY)).rejects.toThrow('date_already_settled')
})

test('a date closed by one schedule change is asked about when a newer schedule uses it', async () => {
  await changePaySchedule(monthly('2027-02-01', 1), TODAY)
  await db.paydays.add({ id: '2027-01-20', status: 'schedule_changed', createdAt: 1, updatedAt: 1 })
  await changePaySchedule(monthly('2027-01-20', 20), TODAY)
  expect(await db.paydays.get('2027-01-20')).toBeUndefined()
})
