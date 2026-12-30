import { beforeEach, expect, test } from 'vitest'
import { changeBillSchedule, payBill, saveBill, skipBill, stopBill, unskipBill } from '../../src/data/bills.js'
import { db } from '../../src/data/db.js'
import { saveSettings } from '../../src/data/settings.js'
import { addBalanceCheck, deleteTransaction, undoDelete } from '../../src/data/transactions.js'
import { unpaidBills } from '../../src/money/safeToSpend.js'
import { cash, rows, TODAY } from './setup.js'

const monthly = (anchor, day) => ({ kind: 'monthly', anchor, days: [day], until: null })
const due = async (through) => unpaidBills(await db.bills.toArray(), await rows(), through).map((b) => b.dueDate)
let id
const pay = (dueDate) => payBill({ billId: id, dueDate, amount: 150000, date: TODAY })

beforeEach(async () => {
  await addBalanceCheck({ amount: 1000000 })
  id = await saveBill({ name: 'Internet', amount: 150000, category: 'bills', schedule: monthly('2027-01-05', 5) })
})

test('paying records an expense and settles that date only', async () => {
  await pay('2027-01-05')
  expect(await cash()).toBe(850000)
  expect((await rows()).find((r) => r.type === 'expense')).toMatchObject({ description: 'Internet', category: 'bills' })
  expect(await due('2027-02-28')).toEqual(['2027-02-05'])
})

test('paying twice at once records one expense', async () => {
  const results = await Promise.allSettled([pay('2027-01-05'), pay('2027-01-05')])
  expect(results.find((r) => r.reason).reason.code).toBe('bill_already_paid')
  expect(await cash()).toBe(850000)
})

test('deleting a payment makes it unpaid, and undo pays it again', async () => {
  const undo = await deleteTransaction(await pay('2027-01-05'))
  expect(await due('2027-01-31')).toEqual(['2027-01-05'])
  await undoDelete(undo)
  expect(await due('2027-01-31')).toEqual([])
})

test('undo is refused when the bill was paid again', async () => {
  const undo = await deleteTransaction(await pay('2027-01-05'))
  await pay('2027-01-05')
  await expect(undoDelete(undo)).rejects.toThrow('changed_since')
})

test('skipping removes one date', async () => {
  await skipBill(id, '2027-01-05')
  expect(await due('2027-02-28')).toEqual(['2027-02-05'])
})

test('stopping keeps what is already due', async () => {
  await stopBill(id, TODAY)
  expect(await due('2027-12-31')).toEqual(['2027-01-05'])
})

test('editing the amount keeps the dates', async () => {
  await saveBill({ id, name: 'Fiber', amount: 200000, category: 'bills' })
  expect(unpaidBills(await db.bills.toArray(), [], '2027-01-31')).toMatchObject([{ name: 'Fiber', amount: 200000 }])
})

test('changing the schedule keeps the overdue date', async () => {
  await changeBillSchedule(id, monthly('2027-02-20', 20), TODAY)
  expect(await due('2027-03-31')).toEqual(['2027-01-05', '2027-02-20', '2027-03-20'])
})

test('a new schedule must start after the last paid date', async () => {
  await pay('2027-02-05')
  await expect(changeBillSchedule(id, monthly('2027-02-03', 3), TODAY)).rejects.toThrow('date_already_settled')
})

test('changing a schedule back and forth never counts a date twice', async () => {
  const today = await saveBill({ name: 'Water', amount: 100, category: 'bills', schedule: monthly(TODAY, 10) })
  await changeBillSchedule(today, monthly('2027-02-01', 1), TODAY)
  await changeBillSchedule(today, monthly(TODAY, 10), TODAY)
  const water = (await db.bills.toArray()).filter((b) => b.id === today)
  expect(unpaidBills(water, [], '2027-01-31').map((b) => b.dueDate)).toEqual([TODAY])
})

test('the currency is fixed once a bill has an amount', async () => {
  await db.transactions.clear()
  await expect(saveSettings({ currency: 'JPY' })).rejects.toThrow('currency_locked')
})

test('a bill needs a name and a real first date', async () => {
  const bill = { name: ' ', amount: 100, category: 'bills', schedule: monthly('2027-01-05', 5) }
  await expect(saveBill(bill)).rejects.toThrow('needs_name')
  await expect(saveBill({ ...bill, name: 'Rent', schedule: monthly('', 5) })).rejects.toThrow('invalid_date')
})

test('a skipped date can be brought back', async () => {
  await skipBill(id, '2027-01-05')
  await unskipBill(id, '2027-01-05')
  expect(await due('2027-01-31')).toEqual(['2027-01-05'])
})
