import { localDate } from '../money/dates.js'
import { paidDueDates } from '../money/ledger.js'
import { changeSchedule, newSchedule } from '../money/schedule.js'
import { db } from './db.js'
import { OwlError } from './errors.js'
import { act } from './settings.js'
import { addTransaction, assertAmount, cleanName } from './transactions.js'

async function findBill(id) {
  const bill = await db.bills.get(id)
  if (!bill) throw new OwlError('not_found')
  return bill
}
const put = (bill) => db.bills.put({ ...bill, updatedAt: Date.now() })

// `schedule` is used for a new bill only; changeBillSchedule changes an existing one.
export const saveBill = ({ id, schedule, name, amount, category }) =>
  act(async () => {
    assertAmount(amount)
    const bill = id
      ? await findBill(id)
      : { id: crypto.randomUUID(), schedules: [newSchedule(schedule)], skipped: [], stoppedOn: null, createdAt: Date.now() }
    await put({ ...bill, name: cleanName(name), amount, category })
    return bill.id
  })

export const payBill = ({ billId, dueDate, ...expense }) =>
  act(async () => {
    const bill = await findBill(billId)
    const paid = paidDueDates(await db.transactions.where({ billId }).toArray(), billId)
    if (paid.has(dueDate)) throw new OwlError('bill_already_paid')
    return addTransaction({
      category: bill.category, description: bill.name, ...expense, type: 'expense', billId, billDueDate: dueDate,
    })
  })

export const skipBill = (id, dueDate) =>
  act(async () => {
    const bill = await findBill(id)
    await put({ ...bill, skipped: [...new Set([...bill.skipped, dueDate])] })
  })

export const stopBill = (id, today = localDate()) =>
  act(async () => put({ ...(await findBill(id)), stoppedOn: today }))

export const changeBillSchedule = (id, schedule, today = localDate()) =>
  act(async () => {
    const bill = await findBill(id)
    const paid = paidDueDates(await db.transactions.where({ billId: id }).toArray(), id)
    const lastSettled = [...paid, ...bill.skipped].sort().at(-1) ?? null
    await put({ ...bill, schedules: changeSchedule(bill.schedules, schedule, today, lastSettled) })
  })

export const unskipBill = (id, dueDate) =>
  act(async () => {
    const bill = await findBill(id)
    await put({ ...bill, skipped: bill.skipped.filter((d) => d !== dueDate) })
  })
