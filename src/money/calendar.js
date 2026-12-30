import { addDays, daysBetween, periodRange } from './dates.js'
import { inRange } from './ledger.js'

const SPENT = { expense: 1, refund: -1 }
const SAVED = { goal_in: 1, goal_out: -1 }

// What was spent and saved on each day of a month such as '2027-01'. `blanks` are the empty places before day 1, from Monday.
export function monthOf(transactions, month) {
  const range = periodRange('monthly', `${month}-01`)
  const days = Array.from({ length: daysBetween(range.start, range.end) + 1 }, (_, i) => ({ date: addDays(range.start, i), spent: 0, saved: 0 }))
  const total = { spent: 0, saved: 0 }
  for (const tx of inRange(transactions, range)) {
    const spent = (SPENT[tx.type] ?? 0) * tx.amount
    // Buying with goal money is spending. It does not undo what was saved.
    const saved = tx.pairId ? 0 : (SAVED[tx.type] ?? 0) * tx.amount
    for (const sum of [days[daysBetween(range.start, tx.date)], total]) {
      sum.spent += spent
      sum.saved += saved
    }
  }
  return { days, blanks: daysBetween(periodRange('weekly', range.start).start, range.start), ...total }
}

export function addMonths(month, n) {
  const [year, number] = month.split('-').map(Number)
  const at = year * 12 + number - 1 + n
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`
}
