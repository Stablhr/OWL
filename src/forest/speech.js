import { budgetUsage } from '../money/budgets.js'
import { addDays, daysBetween, periodRange } from '../money/dates.js'
import { safeToSpend, unpaidBills } from '../money/safeToSpend.js'
import { unansweredPaydays } from '../money/schedule.js'
import { formatDay, formatWeekday, labelOf } from '../ui/format.js'
import { SOON } from './quests.js'

const MOST = 3
const CLOSE = 0.05
// The share of the target at which a tree of each size grows again.
const NEXT = [25, 25, 50, 75, 100]

const dueWhen = (day, today) => ['today', 'tomorrow'][daysBetween(today, day)] ?? formatWeekday(day)

function budgetLine({ transactions, budgets, settings }, today, money) {
  const usage = budgetUsage(transactions, budgets, periodRange(settings.budgetPeriod, today), settings.noticeAt)
  const [tight] = usage.filter((b) => b.level !== 'ok').sort((a, b) => b.percent - a.percent)
  if (!tight) return null
  const what = tight.id === 'overall' ? 'spending' : labelOf(tight.id)
  return `${money(Math.abs(tight.left))} ${tight.left < 0 ? 'over' : 'left'} for ${what} ${settings.budgetPeriod === 'weekly' ? 'this week' : 'this month'}.`
}

function treeLine(trees, money) {
  for (const { name, target, balance, stage, status } of trees) {
    if (status !== 'active' || !target || !NEXT[stage]) continue
    const missing = Math.ceil((target * NEXT[stage]) / 100) - balance
    if (missing > 0 && missing <= target * CLOSE) return `${money(missing)} more and your ${name} tree ${NEXT[stage] === 100 ? 'is full' : 'gets a fruit'}.`
  }
  return null
}

function usualLine(result, money) {
  if (!result) return 'Tell me how much you have and I can help.'
  const { basis, days, perDay } = result
  const perDayText = perDay ? `About ${money(perDay)} a day` : ''
  if (basis !== 'payday') return perDayText && `${perDayText} for the next ${days} days.`
  const until = days === 1 ? 'Payday is tomorrow.' : `${days} days to payday.`
  return perDayText ? `${until} ${perDayText}.` : until
}

// What Diggy can say now, most useful first. Always facts, never about income, purchases or days away.
export function linesFor(data, { quests, trees, today, money }) {
  const { transactions, bills, paydays, settings } = data
  const result = safeToSpend({ ...data, today })
  const due = unpaidBills(bills, transactions, addDays(today, SOON))
  const late = due.find((bill) => bill.dueDate < today)
  const soon = due.find((bill) => bill.dueDate >= today)
  const payWaiting = settings.paydaySnoozedOn !== today && unansweredPaydays(settings.paySchedules, new Set(paydays.map((p) => p.id)), today).length > 0

  return [
    payWaiting && 'Did your pay arrive?',
    result?.amount < 0 &&
      `We're ${money(-result.amount)} short ${result.basis === 'payday' ? `until ${formatDay(addDays(result.end, 1))}` : 'for the next 30 days'}. Let's look at the bills.`,
    late && `${late.name} was due ${formatDay(late.dueDate)}.`,
    soon && `${soon.name} is due ${dueWhen(soon.dueDate, today)}. ${money(soon.amount)}.`,
    budgetLine(data, today, money),
    quests.length > 0 && quests.every((quest) => quest.done) && 'All done for today. See you tomorrow!',
    treeLine(trees, money),
    usualLine(result, money),
  ].filter(Boolean).slice(0, MOST)
}
