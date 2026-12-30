import { beforeEach, expect, test, vi } from 'vitest'
import { resetAll } from '../../src/data/backup.js'
import { loadAll, openDay, spentNothing, undoSpentNothing } from '../../src/data/days.js'
import { db } from '../../src/data/db.js'
import { completeOnboarding } from '../../src/data/onboarding.js'
import { saveSettings } from '../../src/data/settings.js'
import { addBalanceCheck, addTransaction, deleteTransaction, undoDelete } from '../../src/data/transactions.js'
import { buildForest } from '../../src/forest/buildForest.js'
import { TODAY } from './setup.js'

const TOMORROW = '2027-01-11'
const goTo = (day) => vi.setSystemTime(new Date(`${day}T10:00:00+08:00`))
const spend = (date) => addTransaction({ type: 'expense', amount: 100, date, category: 'food' })
const forest = async (today) => buildForest(await loadAll(), today)

beforeEach(() => saveSettings({ onboarded: true, setupDoneAt: 1 }))

test('past days are worked out once, and later deletes do not lower them', async () => {
  const id = await spend(TODAY)
  goTo(TOMORROW)
  await openDay(TOMORROW)
  expect(await db.days.get(TODAY)).toMatchObject({ points: 10 })
  await deleteTransaction(id)
  await openDay(TOMORROW)
  expect((await forest(TOMORROW)).points).toEqual({ today: 0, total: 10 })
})

test('a day that was opened but not used is worth nothing', async () => {
  await openDay(TODAY)
  expect((await db.days.get(TODAY)).points).toBe(null)
  goTo(TOMORROW)
  await openDay(TOMORROW)
  expect((await db.days.get(TODAY)).points).toBe(0)
})

test("the morning's quests stay the same all day", async () => {
  await openDay(TODAY)
  const { quests } = await db.days.get(TODAY)
  expect(quests.map((q) => q.kind)).toEqual(['record', 'start', 'plant'])
  await addBalanceCheck({ amount: 100 })
  await openDay(TODAY)
  expect((await db.days.get(TODAY)).quests).toEqual(quests)
  expect((await forest(TODAY)).quests.map((q) => q.done)).toEqual([false, true, false])
})

test('saying nothing was spent can be undone, and does not block undoing a delete', async () => {
  const undo = await deleteTransaction(await spend(TODAY))
  await spentNothing(TODAY)
  expect((await forest(TODAY)).points.today).toBe(10)
  await undoSpentNothing(TODAY)
  expect((await forest(TODAY)).points.today).toBe(0)
  await undoDelete(undo)
  expect(await db.transactions.count()).toBe(1)
})

test('saying nothing was spent keeps the quests, before or after they are chosen', async () => {
  await spentNothing(TODAY)
  await openDay(TODAY)
  expect(await db.days.get(TODAY)).toMatchObject({ nothingSpent: true, quests: [{ kind: 'record' }, { kind: 'start' }, { kind: 'plant' }] })
})

test('a new user starts at level 1 with no points, and does not see the first look', async () => {
  await resetAll()
  await completeOnboarding({ nickname: 'Ana', currency: 'PHP', cash: 1000, savings: 500, pay: null, bills: [] })
  const all = await loadAll()
  expect(buildForest(all, TODAY)).toMatchObject({ points: { today: 0, total: 0 }, level: { number: 1 }, trees: [{ name: 'My savings', stage: 0 }] })
  expect(all.settings.forestIntroSeen).toBe(true)
})

test('erasing everything also clears the days', async () => {
  await openDay(TODAY)
  await resetAll()
  expect(await db.days.count()).toBe(0)
})
