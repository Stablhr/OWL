import { goalBalance } from '../money/ledger.js'
import { db } from './db.js'
import { OwlError } from './errors.js'
import { act } from './settings.js'
import { addTransaction, assertAmount, assertDate, assertUnassigned, cleanName, updateRow } from './transactions.js'

const NEW_GOAL = { target: null, targetDate: null, priority: 'normal', category: 'other', status: 'active' }

export const saveGoal = ({ id, ...fields }) =>
  act(async () => {
    const now = Date.now()
    const goal = id ? await db.goals.get(id) : { ...NEW_GOAL, id: crypto.randomUUID(), createdAt: now }
    if (!goal) throw new OwlError('not_found')
    const next = { ...goal, ...fields, updatedAt: now }
    next.name = cleanName(next.name)
    if (next.status === 'completed') next.completedAt ??= now
    if (next.target !== null) assertAmount(next.target)
    if (next.targetDate !== null) assertDate(next.targetDate)
    await db.goals.put(next)
    return goal.id
  })

export const addToGoal = ({ goalId, amount, date }) =>
  act(async () => {
    await assertUnassigned(amount)
    return addTransaction({ type: 'goal_in', goalId, amount, date })
  })

async function assertInGoal(goalId, amount, extra = 0) {
  assertAmount(amount)
  if (amount > goalBalance(await db.transactions.toArray(), goalId) + extra) throw new OwlError('more_than_goal')
}

export const takeFromGoal = ({ goalId, amount, date }) =>
  act(async () => {
    await assertInGoal(goalId, amount)
    return addTransaction({ type: 'goal_out', goalId, amount, date })
  })

// The purchase and the goal money it used are two records that share a pairId.
export const buyFromGoal = ({ goalId, fromGoal, expense }) =>
  act(async () => {
    await assertInGoal(goalId, fromGoal)
    if (fromGoal > expense.amount) throw new OwlError('more_than_goal')
    const pairId = crypto.randomUUID()
    await addTransaction({ ...expense, type: 'expense', pairId })
    await addTransaction({ type: 'goal_out', goalId, amount: fromGoal, date: expense.date, pairId })
    return pairId
  })

export const updatePurchase = (pairId, { fromGoal, expense }) =>
  act(async () => {
    const pair = await db.transactions.where({ pairId }).toArray()
    const bought = pair.find((tx) => tx.type === 'expense')
    const used = pair.find((tx) => tx.type === 'goal_out')
    if (!bought || !used) throw new OwlError('not_found')
    await assertInGoal(used.goalId, fromGoal, used.amount)
    if (fromGoal > expense.amount) throw new OwlError('more_than_goal')
    await updateRow(bought.id, expense)
    await updateRow(used.id, { amount: fromGoal, date: expense.date })
  })

export const archiveGoal = (id) =>
  act(async () => {
    if (goalBalance(await db.transactions.toArray(), id) > 0) throw new OwlError('goal_has_money')
    await db.goals.update(id, { status: 'archived', updatedAt: Date.now() })
  })

export const deleteGoal = (id) =>
  act(async () => {
    if (await db.transactions.where({ goalId: id }).count()) throw new OwlError('goal_has_history')
    await db.goals.delete(id)
  })
