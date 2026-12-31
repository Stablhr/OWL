import { goalBalance } from '../money/ledger.js'
import { highest, savingDays } from './trees.js'

const PERCENTS = [25, 50, 75, 100]
const DAYS = [3, 7, 14, 30]

// Diggy's place on the path to a goal's tree, from 0 to 1, with a stop at each quarter of the way.
export function mapFor(goal, transactions) {
  const moves = transactions.filter((tx) => tx.goalId === goal.id)
  const { target } = goal
  // Without a target, days of saving take the place of money.
  const now = target ? goalBalance(moves, goal.id) : savingDays(moves)
  const most = target ? highest(moves) : now
  const needs = target ? PERCENTS.map((percent) => Math.ceil((percent * target) / 100)) : DAYS
  const stops = needs.map((need, i) => ({
    at: (i + 1) / 4, label: target ? `${PERCENTS[i]}%` : `${DAYS[i]} days`, reached: most >= need,
  }))
  const reached = stops.filter((stop) => stop.reached).length

  const ahead = needs.findIndex((need) => need > now)
  const days = target ? null : now
  if (ahead < 0) return { place: 1, stops, reached, days, toNext: null }
  const left = needs[ahead] - now
  if (target) return { place: Math.max(0, now / target), stops, reached, days, toNext: { amount: left } }
  const from = DAYS[ahead - 1] ?? 0
  return { place: (ahead + (now - from) / (DAYS[ahead] - from)) / 4, stops, reached, days, toNext: { days: left } }
}
