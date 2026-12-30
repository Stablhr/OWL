import { minorUnits } from './amount.js'
import { addDays, daysBetween } from './dates.js'
import { cashBalance, paidDueDates, setAside } from './ledger.js'
import { nextPayday, unpaidDueDates } from './schedule.js'

export const unpaidBills = (bills, transactions, through) =>
  bills
    .flatMap((bill) =>
      unpaidDueDates(bill, paidDueDates(transactions, bill.id), through).map((dueDate) => ({
        billId: bill.id, name: bill.name, dueDate, amount: bill.amount,
      })),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

export function safeToSpend({ transactions, bills, paydays, settings, today }) {
  const cash = cashBalance(transactions)
  if (cash === null) return null

  const payday = nextPayday(settings.paySchedules, new Set(paydays.map((p) => p.id)), today)
  const end = payday ? addDays(payday, -1) : addDays(today, 29)
  const days = daysBetween(today, end) + 1
  const goals = setAside(transactions)
  const due = unpaidBills(bills, transactions, end)
  const amount = cash - goals - due.reduce((sum, bill) => sum + bill.amount, 0)
  const unit = minorUnits(settings.currency)

  return {
    amount,
    perDay: amount > 0 ? Math.floor(amount / days / unit) * unit : null,
    days, start: today, end,
    basis: payday ? 'payday' : 'thirty_days',
    cash, setAside: goals, bills: due,
  }
}
