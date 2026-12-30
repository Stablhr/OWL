import { pointsByDay } from '../forest/points.js'
import { chooseQuests } from '../forest/quests.js'
import { db } from './db.js'
import { getSettings } from './settings.js'

export async function loadAll() {
  const [transactions, goals, bills, budgets, paydays, days, settings] = await Promise.all([
    db.transactions.toArray(), db.goals.toArray(), db.bills.toArray(), db.budgets.toArray(), db.paydays.toArray(), db.days.toArray(), getSettings(),
  ])
  return { transactions, goals, bills, budgets, paydays, days, settings }
}

const NEW_DAY = { points: null, quests: null, nothingSpent: false }

// These do not use act(), because a day is not a change to someone's records: it must not end an Undo or ask for a backup.
const change = (id, changes) =>
  db.transaction('rw', db.days, async () => db.days.put({ ...NEW_DAY, ...(await db.days.get(id)), id, ...changes }))

export const spentNothing = (today) => change(today, { nothingSpent: true })
export const undoSpentNothing = (today) => change(today, { nothingSpent: false })

// Fixes the points of days that are over, so correcting an old record never lowers a level, and picks today's quests.
export const openDay = (today) =>
  db.transaction('rw', db.tables, async () => {
    const data = await loadAll()
    const saved = new Map(data.days.map((day) => [day.id, day]))
    const points = pointsByDay(data)
    const over = [...new Set([...points.keys(), ...saved.keys()])].filter((id) => id < today && (saved.get(id)?.points ?? null) === null)
    await db.days.bulkPut(over.map((id) => ({ ...NEW_DAY, ...saved.get(id), id, points: points.get(id) ?? 0 })))
    if (!saved.get(today)?.quests) await db.days.put({ ...NEW_DAY, ...saved.get(today), id: today, quests: chooseQuests(data, today) })
  })
