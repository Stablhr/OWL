import { OwlError } from '../data/errors.js'
import { addDays, dayInMonth, daysBetween, isDate } from './dates.js'

const min = (a, b) => (a < b ? a : b)
const max = (a, b) => (a > b ? a : b)

function* datesFrom({ kind, anchor, days }, from) {
  if (kind === 'once') yield anchor
  if (kind === 'weekly' || kind === 'biweekly') {
    const step = kind === 'weekly' ? 7 : 14
    const skipped = Math.max(0, Math.ceil(daysBetween(anchor, from) / step))
    for (let n = skipped; ; n++) yield addDays(anchor, n * step)
  }
  let [year, month] = from.split('-').map(Number)
  if (kind === 'monthly' || kind === 'twice_monthly') {
    for (; ; month === 12 ? ((month = 1), year++) : month++) {
      yield* new Set(days.toSorted((a, b) => a - b).map((day) => dayInMonth(year, month, day)))
    }
  }
  if (kind === 'yearly') {
    const [, anchorMonth, anchorDay] = anchor.split('-').map(Number)
    for (; ; year++) yield dayInMonth(year, anchorMonth, anchorDay)
  }
}

export function occurrences(schedule, from, to) {
  if (schedule.kind === 'irregular') return []
  const start = max(from, schedule.anchor)
  const end = schedule.until ? min(to, schedule.until) : to
  const dates = []
  for (const date of datesFrom(schedule, start)) {
    if (date > end) break
    if (date >= start) dates.push(date)
  }
  return dates
}

// Fills the parts a form may leave out, and refuses a missing first date.
export function newSchedule({ kind, anchor = null, days = [] }) {
  if (kind !== 'irregular' && !isDate(anchor)) throw new OwlError('invalid_date')
  return { kind, anchor, days, until: null }
}

const allOccurrences = (schedules, from, to) =>
  [...new Set(schedules.flatMap((schedule) => occurrences(schedule, from, to)))].sort()

export const nextPayday = (paySchedules, closedDates, today) =>
  // A year ahead covers every schedule, including paydays confirmed early.
  allOccurrences(paySchedules, addDays(today, 1), addDays(today, 366)).find((d) => !closedDates.has(d)) ?? null

export const unansweredPaydays = (paySchedules, closedDates, today) =>
  allOccurrences(paySchedules, '0000-01-01', today).filter((d) => !closedDates.has(d))

export function unpaidDueDates(bill, paidDates, through) {
  const end = bill.stoppedOn ? min(through, bill.stoppedOn) : through
  return allOccurrences(bill.schedules, '0000-01-01', end).filter(
    (d) => !paidDates.has(d) && !bill.skipped.includes(d),
  )
}

export function changeSchedule(schedules, wanted, today, lastSettled) {
  const next = newSchedule(wanted)
  if (next.anchor && lastSettled && next.anchor <= lastSettled) throw new OwlError('date_already_settled')
  if (!schedules.length) return [next]
  const lastOldDay = next.anchor ? min(today, addDays(next.anchor, -1)) : today
  const until = lastSettled ? max(lastSettled, lastOldDay) : lastOldDay
  return [...schedules.slice(0, -1), { ...schedules.at(-1), until }, next]
}
