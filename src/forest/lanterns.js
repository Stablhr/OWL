import { periodRange } from '../money/dates.js'
import { paidDueDates } from '../money/ledger.js'
import { unpaidDueDates } from '../money/schedule.js'

const SHOWN = 6

// One for each time a bill is due this month, lit once it is paid.
export function lanternsOf(bills, transactions, today) {
  const { start, end } = periodRange('monthly', today)
  const all = bills.flatMap((bill) => {
    const paid = paidDueDates(transactions, bill.id)
    const lantern = (isPaid) => (dueDate) => ({ billId: bill.id, name: bill.name, dueDate, paid: isPaid })
    return [...unpaidDueDates(bill, paid, end).map(lantern(false)), ...[...paid].map(lantern(true))]
  })
  const order = (a, b) => a.paid - b.paid || (a.paid ? b.dueDate.localeCompare(a.dueDate) : a.dueDate.localeCompare(b.dueDate))
  return all.filter(({ dueDate }) => dueDate >= start && dueDate <= end).sort(order).slice(0, SHOWN)
}
