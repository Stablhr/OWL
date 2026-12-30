import { expect, test } from 'vitest'
import { db } from '../../src/data/db.js'
import { getSettings, saveSettings } from '../../src/data/settings.js'
import {
  addBalanceCheck, addTransaction, deleteTransaction, undoDelete, updateTransaction,
} from '../../src/data/transactions.js'
import { cash, rows, TODAY } from './setup.js'

const expense = (amount, extra) => addTransaction({ type: 'expense', amount, date: TODAY, category: 'food', ...extra })
const checkOn = (date, amount) => addBalanceCheck({ amount, date })

test('late first balance is exact', async () => {
  await expense(50000)
  await addBalanceCheck({ amount: 500000 })
  expect(await cash()).toBe(500000)
  await expense(20000)
  expect(await cash()).toBe(480000)
})

test('backdated expense is included by default', async () => {
  await checkOn('2027-01-05', 500000)
  await expense(30000, { date: '2027-01-04' })
  expect(await cash()).toBe(500000)
  await expense(30000, { date: '2027-01-04', included: false })
  expect(await cash()).toBe(470000)
})

test('a same-day expense can be marked as already included', async () => {
  await addBalanceCheck({ amount: 500000 })
  await expense(30000, { included: true })
  expect(await cash()).toBe(500000)
})

test('editing an included amount leaves cash alone', async () => {
  await checkOn('2027-01-05', 500000)
  const id = await expense(30000, { date: '2027-01-04' })
  await updateTransaction(id, { amount: 90000 })
  expect(await cash()).toBe(500000)
})

test('changing its date applies the default again', async () => {
  await checkOn('2027-01-05', 500000)
  const id = await expense(30000, { date: '2027-01-04' })
  await updateTransaction(id, { date: '2027-01-06' })
  expect(await cash()).toBe(470000)
})

test('a counted record stays counted when only its amount changes', async () => {
  await checkOn('2027-01-05', 500000)
  const id = await expense(30000, { date: '2027-01-04', included: false })
  await updateTransaction(id, { amount: 40000 })
  expect(await cash()).toBe(460000)
})

test('deleting the latest check moves its records to the previous one', async () => {
  await checkOn('2027-01-05', 500000)
  await expense(30000)
  const check = await addBalanceCheck({ amount: 400000 })
  await expense(10000)
  expect(await cash()).toBe(390000)
  const undo = await deleteTransaction(check)
  expect(await cash()).toBe(460000)
  await undoDelete(undo)
  expect(await cash()).toBe(390000)
})

test('an older check cannot be deleted', async () => {
  const first = await addBalanceCheck({ amount: 500000 })
  await addBalanceCheck({ amount: 400000 })
  await expect(deleteTransaction(first)).rejects.toThrow('not_latest_check')
})

test('a check remembers what the balance was before it', async () => {
  await addBalanceCheck({ amount: 500000 })
  await expense(30000)
  const id = await addBalanceCheck({ amount: 0 })
  expect(await db.transactions.get(id)).toMatchObject({ seq: 2, previousCash: 470000, amount: 0 })
})

test('undo twice restores one record', async () => {
  const undo = await deleteTransaction(await expense(100))
  expect(await rows()).toHaveLength(0)
  await Promise.all([undoDelete(undo), undoDelete(undo)])
  expect(await rows()).toHaveLength(1)
})

test('saving a record deleted elsewhere is refused', async () => {
  const id = await expense(100)
  await deleteTransaction(id)
  await expect(updateTransaction(id, { amount: 200 })).rejects.toThrow('not_found')
  await expect(deleteTransaction(id)).rejects.toThrow('not_found')
  expect(await rows()).toHaveLength(0)
})

test('rejects a future date', async () => {
  await expect(expense(100, { date: '2027-01-11' })).rejects.toThrow('future_date')
  const id = await expense(100)
  await expect(updateTransaction(id, { date: '2027-01-11' })).rejects.toThrow('future_date')
})

test('rejects a blank or impossible date', async () => {
  for (const date of ['', undefined, '0026-12-30', '2026-02-30', 'soon']) {
    await expect(expense(100, { date })).rejects.toThrow('invalid_date')
  }
})

test('rejects zero and fractional amounts', async () => {
  for (const amount of [0, 1.5, -1, NaN, '100']) await expect(expense(amount)).rejects.toThrow('invalid_amount')
  expect(await rows()).toHaveLength(0)
})

test('currency locks after the first transaction', async () => {
  expect((await getSettings()).currency).toBe('PHP')
  await saveSettings({ currency: 'USD' })
  await expense(100)
  await expect(saveSettings({ currency: 'PHP' })).rejects.toThrow('currency_locked')
  await saveSettings({ currency: 'USD', nickname: 'Ana' })
  expect(await getSettings()).toMatchObject({ currency: 'USD', nickname: 'Ana' })
})

test('every change to records is noted for the backup reminder', async () => {
  const id = await expense(100)
  await db.settings.update('app', { lastChangeAt: 0 })
  await deleteTransaction(id)
  expect((await getSettings()).lastChangeAt).toBe(Date.now())
})

test('a balance cannot be dated in the future', async () => {
  await expect(checkOn('2027-01-11', 100)).rejects.toThrow('future_date')
})

test('undo is refused once something else has changed', async () => {
  await addBalanceCheck({ amount: 1000000 })
  const undo = await deleteTransaction(await addBalanceCheck({ amount: 800000 }))
  await expense(100000)
  await expect(undoDelete(undo)).rejects.toThrow('changed_since')
  expect(await cash()).toBe(900000)
})
