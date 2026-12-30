const inUtc = (day, options) =>
  new Intl.DateTimeFormat('en', { timeZone: 'UTC', ...options }).format(new Date(`${day}T00:00:00Z`))

export const formatDay = (day) => inUtc(day, { month: 'short', day: 'numeric' })
export const formatLongDay = (day) => inUtc(day, { weekday: 'long', month: 'long', day: 'numeric' })
export const formatWeekday = (day) => inUtc(day, { weekday: 'long' })
export const formatFullDay = (day) => inUtc(day, { month: 'short', day: 'numeric', year: 'numeric' })

export const labelOf = (id) => (id ? (id[0].toUpperCase() + id.slice(1)).replaceAll('_', ' ') : '')
