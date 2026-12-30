import { minorUnits } from '../money/amount.js'

const inUtc = (day, options) =>
  new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(new Date(`${day}T00:00:00Z`))

export const formatDay = (day) => inUtc(day, { month: 'short', day: 'numeric' })
export const formatLongDay = (day) => inUtc(day, { weekday: 'long', month: 'long', day: 'numeric' })
export const formatDayName = (day) => inUtc(day, { month: 'long', day: 'numeric' })
export const formatMonth = (month) => inUtc(`${month}-01`, { month: 'long', year: 'numeric' })
export const formatWeekday = (day) => inUtc(day, { weekday: 'long' })
export const formatFullDay = (day) => inUtc(day, { month: 'short', day: 'numeric', year: 'numeric' })

export const labelOf = (id) => (id ? (id[0].toUpperCase() + id.slice(1)).replaceAll('_', ' ') : '')

// A whole amount without its currency, short enough for a day in the calendar.
export function shortAmount(minor, currency) {
  const units = minor / minorUnits(currency)
  if (units > 0 && units < 1) return '<1'
  const whole = Math.round(units)
  if (whole < 100_000) return new Intl.NumberFormat('en').format(whole)
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: whole < 1_000_000 ? 0 : 1 }).format(whole)
}
