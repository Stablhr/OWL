import { beforeEach, expect, test } from 'vitest'
import { changeBillSchedule, payBill, saveBill, skipBill, stopBill } from '../../src/data/bills.js'
import { db } from '../../src/data/db.js'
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
  await expect(undoDelete(undo)).rejects.toThrow('bill_already_paid')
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
