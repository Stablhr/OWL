import { daysBetween } from './dates.js'

export function requiredPace(goal, balance, today) {
  const remaining = (goal.target ?? 0) - balance
  if (goal.status !== 'active' || !goal.targetDate || remaining <= 0) return null
  if (goal.targetDate < today) return 'overdue'
  const days = Math.max(1, daysBetween(today, goal.targetDate))
  const per = (n) => Math.min(remaining, Math.ceil((remaining * n) / days))
  return { perDay: per(1), perWeek: per(7), perMonth: per(30) }
}
