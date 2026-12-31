import { localDate } from '../money/dates.js'
import { goalBalance } from '../money/ledger.js'

const FULL = 5
const BY_PERCENT = [10, 25, 50, 75, 100]
const BY_DAYS = [[30, FULL], [14, 3], [7, 2], [3, 1]]
const FRUIT = [0, 0, 1, 2, 3, 4]

const PRIORITY = { high: 0, normal: 1, low: 2 }
export const byPriority = (a, b) => PRIORITY[a.priority] - PRIORITY[b.priority] || a.createdAt - b.createdAt

// The most a goal has held, in the order it was recorded (a purchase can carry an earlier date), so using the money never cuts the tree down.
export function highest(moves) {
  let balance = 0
  let most = 0
  for (const tx of moves.toSorted((a, b) => a.createdAt - b.createdAt)) {
    balance += tx.type === 'goal_in' ? tx.amount : -tx.amount
    most = Math.max(most, balance)
  }
  return most
}

// Different days on which money was added, by the day it was recorded.
export const savingDays = (moves) =>
  new Set(moves.filter((tx) => tx.type === 'goal_in').map((tx) => localDate(new Date(tx.createdAt)))).size

export function treeFor(goal, transactions) {
  const moves = transactions.filter((tx) => tx.goalId === goal.id)
  const balance = goalBalance(moves, goal.id)
  const { id, name, target, status } = goal
  const tree = { id, name, target, status, balance }
  if (target) {
    const most = highest(moves)
    const stage = BY_PERCENT.filter((percent) => most * 100 >= percent * target).length
    return { ...tree, stage, fruit: FRUIT[stage], golden: stage === FULL, flowers: false, percent: Math.floor((balance * 100) / target) }
  }
  const days = savingDays(moves)
  const stage = BY_DAYS.find(([from]) => days >= from)?.[1] ?? 0
  return { ...tree, stage, fruit: 0, golden: false, flowers: true, percent: null }
}

export function treesOf(goals, transactions) {
  const treeOf = (goal) => treeFor(goal, transactions)
  const growing = goals.filter((g) => g.status === 'active' || g.status === 'paused').sort(byPriority)
  // Before `completedAt` was saved, an archived goal only shows it was finished by having reached its target.
  const finished = (g) => g.status === 'completed' || (g.status === 'archived' && (g.completedAt || treeOf(g).golden))
  return { trees: growing.map(treeOf), grove: goals.filter(finished).map(treeOf) }
}
