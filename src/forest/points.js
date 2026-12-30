import { localDate } from '../money/dates.js'

export const DAILY_LIMIT = 50

// Each earns once a day. The amounts of money never matter.
export const EARNING = [
  { id: 'record', points: 10, label: 'Record spending, income or a refund, or say you spent nothing' },
  { id: 'goal', points: 20, label: 'Add money to a goal' },
  { id: 'bill', points: 15, label: 'Pay a bill' },
  { id: 'payday', points: 10, label: 'Say if your pay arrived' },
  { id: 'balance', points: 10, label: 'Check your balance' },
  { id: 'plan', points: 10, label: 'Create a goal, bill or budget' },
  { id: 'backup', points: 10, label: 'Export a backup' },
]
const POINTS = Object.fromEntries(EARNING.map(({ id, points }) => [id, points]))

// Setup saves everything within a moment. Before its end was saved, the first minute stands in for it.
const setupEnd = ({ setupDoneAt, createdAt }) => setupDoneAt ?? (createdAt ?? 0) + 60_000

// The day something was done on this device, whatever date was typed. Null for setup.
export const dayMade = (time, settings) => (time > setupEnd(settings) ? localDate(new Date(time)) : null)

// One action counts in one place only: a paid bill or a received payday is not also "recorded".
const kindOf = (tx) =>
  tx.type === 'balance_check' ? 'balance' : tx.billId ? 'bill' : tx.paydayDate || tx.type.startsWith('goal_') ? null : 'record'

// Map of day to the set of things that earned points on it.
export function earnedByDay({ transactions, goals, bills, budgets, paydays, days, settings }) {
  const earned = new Map()
  const add = (day, kind) => day && kind && earned.set(day, (earned.get(day) ?? new Set()).add(kind))
  const intoGoals = new Map()

  for (const tx of transactions) {
    const day = dayMade(tx.createdAt, settings)
    add(day, kindOf(tx))
    // Money that left a goal for a purchase does not undo that day's saving.
    if (tx.type.startsWith('goal_') && !tx.pairId) intoGoals.set(day, (intoGoals.get(day) ?? 0) + (tx.type === 'goal_in' ? tx.amount : -tx.amount))
  }
  for (const [day, amount] of intoGoals) if (amount > 0) add(day, 'goal')
  for (const row of [...goals, ...bills, ...budgets]) add(dayMade(row.createdAt, settings), 'plan')
  for (const payday of paydays) if (payday.status !== 'schedule_changed') add(dayMade(payday.createdAt, settings), 'payday')
  for (const day of days) if (day.nothingSpent) add(day.id, 'record')
  if (settings.lastExportAt) add(dayMade(settings.lastExportAt, settings), 'backup')
  return earned
}

const worth = (kinds) => Math.min(DAILY_LIMIT, [...kinds].reduce((sum, kind) => sum + POINTS[kind], 0))

export const pointsByDay = (data) => new Map([...earnedByDay(data)].map(([day, kinds]) => [day, worth(kinds)]))

export function totalPoints(data, today) {
  const points = worth(earnedByDay(data).get(today) ?? [])
  return { today: points, total: data.days.reduce((sum, day) => sum + (day.id < today ? (day.points ?? 0) : 0), points) }
}
