import { db } from './db.js'
import { act } from './settings.js'
import { assertAmount } from './transactions.js'

export const setBudget = (id, limit) =>
  act(async () => {
    if (limit === null) return db.budgets.delete(id)
    assertAmount(limit)
    const now = Date.now()
    const { createdAt = now } = (await db.budgets.get(id)) ?? {}
    await db.budgets.put({ id, limit, createdAt, updatedAt: now })
  })
