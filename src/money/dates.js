const DAY = 86_400_000
const pad = (n) => String(n).padStart(2, '0')
const toUtc = (day) => Date.parse(`${day}T00:00:00Z`)
const fromUtc = (ms) => {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

export const isDate = (day) =>
  typeof day === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(day) && !Number.isNaN(toUtc(day)) && fromUtc(toUtc(day)) === day

export const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const addDays = (day, n) => fromUtc(toUtc(day) + n * DAY)

export const daysBetween = (a, b) => (toUtc(b) - toUtc(a)) / DAY

export function dayInMonth(year, month, day) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return `${year}-${pad(month)}-${pad(Math.min(day, last))}`
}

export function periodRange(kind, day) {
  if (kind === 'weekly') {
    const sinceMonday = (new Date(toUtc(day)).getUTCDay() + 6) % 7
    const start = addDays(day, -sinceMonday)
    return { start, end: addDays(start, 6) }
  }
  const [year, month] = day.split('-').map(Number)
  return { start: dayInMonth(year, month, 1), end: dayInMonth(year, month, 31) }
}
