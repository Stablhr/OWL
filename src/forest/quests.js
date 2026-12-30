import { backupDue } from '../data/backup.js'
import { addDays, daysBetween, localDate } from '../money/dates.js'
import { goalBalance, latestCheck, paidDueDates } from '../money/ledger.js'
import { safeToSpend, unpaidBills } from '../money/safeToSpend.js'
import { unansweredPaydays, unpaidDueDates } from '../money/schedule.js'
import { dayMade, earnedByDay } from './points.js'
import { byPriority } from './trees.js'

const MOST = 3
export const SOON = 3
const CHECK_AFTER = 14

const waitingPaydays = ({ settings, paydays }, today) =>
  unansweredPaydays(settings.paySchedules, new Set(paydays.map((p) => p.id)), today)

// Chosen once a day. Whether each is done is never saved, only read from the records.
export function chooseQuests(data, today) {
  const { transactions, goals, bills, budgets, settings } = data
  const [payday] = waitingPaydays(data, today)
  const [bill] = unpaidBills(bills, transactions, addDays(today, SOON))
  const check = latestCheck(transactions)
  const goal = goals
    .filter((g) => g.status === 'active' && (!g.target || goalBalance(transactions, g.id) < g.target))
    .sort(byPriority)[0]

  const others = [
    payday && { kind: 'payday', id: payday },
    bill && { kind: 'bill', id: bill.billId, dueDate: bill.dueDate },
    !check && { kind: 'start' },
    !goals.length && { kind: 'plant' },
    goal && safeToSpend({ ...data, today })?.amount > 0 && { kind: 'water', id: goal.id },
    backupDue({ settings, today }) && { kind: 'backup' },
    check && daysBetween(localDate(new Date(check.createdAt)), today) > CHECK_AFTER && { kind: 'check' },
    !budgets.length && { kind: 'budget' },
  ]
  return [{ kind: 'record' }, ...others.filter(Boolean)].slice(0, MOST)
}

export function questsNow(quests, data, today) {
  const { transactions, goals, bills, budgets, days, settings } = data
  const earned = earnedByDay(data).get(today) ?? new Set()
  const isNew = (row) => dayMade(row.createdAt, settings) === today

  const kinds = {
    record: () => ({
      label: "Record today's spending",
      done:
        days.some((d) => d.id === today && d.nothingSpent) ||
        transactions.some((tx) => (tx.type === 'expense' || tx.type === 'refund') && !tx.billId && isNew(tx)),
    }),
    payday: ({ id }) => ({
      label: 'Tell Diggy if your pay arrived',
      done: settings.paydaySnoozedOn === today || !waitingPaydays(data, today).includes(id),
    }),
    bill: ({ id, dueDate }) => {
      const bill = bills.find((b) => b.id === id)
      return {
        label: bill ? `Get ready for ${bill.name}` : 'Check your bills',
        done: !bill || !unpaidDueDates(bill, paidDueDates(transactions, id), dueDate).includes(dueDate),
      }
    },
    start: () => ({ label: 'Add how much you have now', done: earned.has('balance') }),
    plant: () => ({ label: 'Plant your first tree', done: goals.some(isNew) }),
    water: ({ id }) => {
      const goal = goals.find((g) => g.id === id && g.status === 'active')
      return { label: goal ? `Water your ${goal.name} tree` : 'Add to a goal', done: earned.has('goal') }
    },
    backup: () => ({ label: 'Make a backup', done: earned.has('backup') }),
    check: () => ({ label: 'Check that your balance is right', done: earned.has('balance') }),
    budget: () => ({ label: 'Set a budget', done: budgets.some(isNew) }),
  }
  return quests.map((quest) => ({ ...quest, ...kinds[quest.kind](quest) }))
}
