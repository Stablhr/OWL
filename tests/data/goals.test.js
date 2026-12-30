import { beforeEach, expect, test, vi } from 'vitest'
import { setBudget } from '../../src/data/budgets.js'
import { db } from '../../src/data/db.js'
import {
  addToGoal, archiveGoal, buyFromGoal, deleteGoal, saveGoal, takeFromGoal, updatePurchase,
} from '../../src/data/goals.js'
import { addBalanceCheck, deleteTransaction, undoDelete, updateTransaction } from '../../src/data/transactions.js'
import { goalBalance, setAside } from '../../src/money/ledger.js'
import { cash, rows, TODAY } from './setup.js'

const reserved = async () => setAside(await rows())
const laptop = (amount) => ({ amount, date: TODAY, category: 'shopping', description: 'Laptop' })
let goalId
const add = (amount) => addToGoal({ goalId, amount, date: TODAY })
const buy = (fromGoal, amount) => buyFromGoal({ goalId, fromGoal, expense: laptop(amount) })

beforeEach(async () => {
  goalId = await saveGoal({ name: 'Laptop', target: 3000000, targetDate: null, priority: 'high', category: 'gadget' })
})

test('adding needs a balance first', async () => {
  await expect(add(100)).rejects.toThrow('needs_balance')
})

test('adding sets money aside without changing cash, up to what is unassigned', async () => {
  await addBalanceCheck({ amount: 1000 })
  await add(600)
  expect([await cash(), await reserved()]).toEqual([1000, 600])
  await expect(add(401)).rejects.toThrow('more_than_unassigned')
  await add(400)
})

test('raising a contribution is limited the same way', async () => {
  await addBalanceCheck({ amount: 1000 })
  const id = await add(600)
  await updateTransaction(id, { amount: 1000 })
  await expect(updateTransaction(id, { amount: 1001 })).rejects.toThrow('more_than_unassigned')
})

test('taking money back is limited to the goal', async () => {
  await addBalanceCheck({ amount: 1000 })
  await add(600)
  await takeFromGoal({ goalId, amount: 200, date: TODAY })
  expect([await cash(), await reserved()]).toEqual([1000, 400])
  await expect(takeFromGoal({ goalId, amount: 401, date: TODAY })).rejects.toThrow('more_than_goal')
})

test('a contribution already used cannot be deleted or lowered', async () => {
  await addBalanceCheck({ amount: 1000 })
  const id = await add(600)
  await takeFromGoal({ goalId, amount: 500, date: TODAY })
  await expect(deleteTransaction(id)).rejects.toThrow('goal_below_zero')
  await expect(updateTransaction(id, { amount: 499 })).rejects.toThrow('goal_below_zero')
  expect(await reserved()).toBe(100)
})

test('buying from a goal is one purchase, deleted and restored as one', async () => {
  await addBalanceCheck({ amount: 4000000 })
  await add(2500000)
  await buy(2500000, 3000000)
  expect([await cash(), await reserved()]).toEqual([1000000, 0])
  const pair = (await rows()).filter((r) => r.pairId)
  expect(pair).toHaveLength(2)
  expect(pair[0].pairId).toBe(pair[1].pairId)

  for (const row of pair) {
    const undo = await deleteTransaction(row.id)
    expect([await cash(), await reserved()]).toEqual([4000000, 2500000])
    await undoDelete(undo)
    expect([await cash(), await reserved()]).toEqual([1000000, 0])
  }
})

test('the goal part cannot exceed the goal or the price', async () => {
  await addBalanceCheck({ amount: 5000 })
  await add(1000)
  await expect(buy(1001, 2000)).rejects.toThrow('more_than_goal')
  await expect(buy(600, 500)).rejects.toThrow('more_than_goal')
  expect(await cash()).toBe(5000)
})

test('editing a purchase changes both parts, and only together', async () => {
  await addBalanceCheck({ amount: 5000 })
  await add(1000)
  const pairId = await buy(1000, 2000)
  await updatePurchase(pairId, { fromGoal: 900, expense: { ...laptop(1500), date: '2027-01-09' } })
  expect((await rows()).filter((r) => r.pairId).map((r) => r.date)).toEqual(['2027-01-09', '2027-01-09'])
  await updatePurchase(pairId, { fromGoal: 900, expense: laptop(1500) })
  expect([await cash(), await reserved()]).toEqual([3500, 100])
  await expect(updatePurchase(pairId, { fromGoal: 1001, expense: laptop(1500) })).rejects.toThrow('more_than_goal')
  const expense = (await rows()).find((r) => r.type === 'expense')
  await expect(updateTransaction(expense.id, { amount: 1 })).rejects.toThrow('edit_as_purchase')
})

test('a goal with money cannot be archived, one with history cannot be deleted', async () => {
  await addBalanceCheck({ amount: 1000 })
  await add(600)
  await expect(archiveGoal(goalId)).rejects.toThrow('goal_has_money')
  await takeFromGoal({ goalId, amount: 600, date: TODAY })
  await expect(deleteGoal(goalId)).rejects.toThrow('goal_has_history')
  await archiveGoal(goalId)
  expect(goalBalance(await rows(), goalId)).toBe(0)
  const unused = await saveGoal({ name: 'Trip', target: null, targetDate: null, priority: 'low', category: 'travel' })
  await deleteGoal(unused)
  expect(await db.goals.toArray()).toMatchObject([{ id: goalId, status: 'archived' }])
})

test('budgets are set, changed and removed', async () => {
  await setBudget('food', 1000)
  await setBudget('food', 2000)
  expect(await db.budgets.toArray()).toMatchObject([{ id: 'food', limit: 2000 }])
  await expect(setBudget('food', 0)).rejects.toThrow('invalid_amount')
  await setBudget('food', null)
  expect(await db.budgets.count()).toBe(0)
})

test('deleting a purchase from an archived goal brings the goal back', async () => {
  await addBalanceCheck({ amount: 1000 })
  await add(500)
  await buy(500, 500)
  await archiveGoal(goalId)
  await deleteTransaction((await rows()).find((r) => r.type === 'expense').id)
  expect(await db.goals.get(goalId)).toMatchObject({ status: 'active' })
})

test('a goal needs a name and nothing else', async () => {
  const id = await saveGoal({ name: ' My savings ' })
  expect(await db.goals.get(id)).toMatchObject({ name: 'My savings', target: null, targetDate: null, status: 'active' })
  await expect(saveGoal({ name: ' ' })).rejects.toThrow('needs_name')
  await expect(saveGoal({ name: 'Trip', targetDate: 'soon' })).rejects.toThrow('invalid_date')
})

test('money cannot go to a goal deleted in another window', async () => {
  await addBalanceCheck({ amount: 1000 })
  await deleteGoal(goalId)
  await expect(add(100)).rejects.toThrow('not_found')
  expect(await reserved()).toBe(0)
})

test('completing a goal records when, once', async () => {
  const id = await saveGoal({ name: 'Trip' })
  await saveGoal({ id, status: 'completed' })
  const first = (await db.goals.get(id)).completedAt
  expect(first).toBeGreaterThan(0)
  vi.setSystemTime(Date.now() + 60_000)
  await saveGoal({ id, status: 'active' })
  await saveGoal({ id, status: 'completed' })
  expect((await db.goals.get(id)).completedAt).toBe(first)
})
