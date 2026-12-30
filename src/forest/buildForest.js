import { lanternsOf } from './lanterns.js'
import { levelFor } from './levels.js'
import { totalPoints } from './points.js'
import { questsNow } from './quests.js'
import { treesOf } from './trees.js'

// Everything the forest shows, worked out from the records.
export function buildForest(data, today) {
  const points = totalPoints(data, today)
  return {
    today,
    points,
    level: levelFor(points.total),
    ...treesOf(data.goals, data.transactions),
    lanterns: lanternsOf(data.bills, data.transactions, today),
    quests: questsNow(data.days.find((day) => day.id === today)?.quests ?? [], data, today),
  }
}
