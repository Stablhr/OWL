import { beforeEach, expect, test } from 'vitest'
import {
  backupDue, createBackup, markExported, readBackup, resetAll, restoreBackup,
} from '../../src/data/backup.js'
import { payBill, saveBill } from '../../src/data/bills.js'
import { setBudget } from '../../src/data/budgets.js'
import { loadAll, openDay } from '../../src/data/days.js'
import { db } from '../../src/data/db.js'
import { addToGoal, buyFromGoal, saveGoal } from '../../src/data/goals.js'
import { confirmPayday } from '../../src/data/paydays.js'
import { getSettings, saveSettings } from '../../src/data/settings.js'
import { addBalanceCheck, addTransaction } from '../../src/data/transactions.js'
import { TODAY } from './setup.js'

const everything = async () =>
  Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()])))

beforeEach(async () => {
  await saveSettings({ onboarded: true, nickname: 'Ana', paySchedules: [{ kind: 'twice_monthly', anchor: '2026-12-30', days: [15, 30], until: null }] })
  await addTransaction({ type: 'expense', amount: 100, date: TODAY, category: 'food' })
  await addBalanceCheck({ amount: 1000000 })
  await confirmPayday({ paydayDate: '2026-12-30', amount: 500000, date: TODAY })
  const billId = await saveBill({ name: 'Internet', amount: 1500, category: 'bills', schedule: { kind: 'monthly', anchor: '2027-01-05', days: [5], until: null } })
  await payBill({ billId, dueDate: '2027-01-05', amount: 1500, date: TODAY })
  const goalId = await saveGoal({ name: 'Laptop', target: 5000, targetDate: '2027-06-01', priority: 'high', category: 'gadget' })
  await addToGoal({ goalId, amount: 4000, date: TODAY })
  await buyFromGoal({ goalId, fromGoal: 3000, expense: { amount: 3500, date: TODAY, category: 'shopping' } })
  await setBudget('food', 5000)
  await saveGoal({ name: 'My savings' })
  await saveBill({ name: 'Rent', amount: 100, category: 'bills', schedule: { kind: 'monthly', anchor: '2027-02-01', days: [1] } })
})

test('backup then restore returns identical tables', async () => {
  const before = await everything()
  const { filename, text } = await createBackup()
  expect(filename).toBe('owllet-backup-2027-01-10.json')
  before.settings[0].lastExportAt = Date.now() // so a restore does not ask for a backup at once
  await resetAll()
  expect(Object.values(await everything()).flat()).toEqual([])
  const backup = readBackup(text)
  expect(backup).toMatchObject({ ok: true, counts: { transactions: 7, goals: 2, bills: 2, budgets: 1, paydays: 1 } })
  await restoreBackup(backup.data)
  expect(await everything()).toEqual(before)
})

test('refuses files that are not Owllet backups', () => {
  for (const text of ['', 'hello', 'null', '[]', '{"app":"other"}']) {
    expect(readBackup(text)).toEqual({ ok: false, reason: 'not_owl' })
  }
})

test('refuses a newer version', async () => {
  const file = JSON.parse((await createBackup()).text)
  expect(readBackup(JSON.stringify({ ...file, formatVersion: 3 }))).toEqual({ ok: false, reason: 'newer_version' })
})

const find = (t, type) => t.transactions.find((tx) => tx.type === type)
test.each([
  ['a missing table', (t) => delete t.goals],
  ['a fractional amount', (t) => (find(t, 'income').amount = 1.5)],
  ['a negative amount', (t) => (find(t, 'income').amount = -5)],
  ['an impossible date', (t) => (find(t, 'income').date = '2027-02-30')],
  ['an unknown type', (t) => (find(t, 'income').type = 'gift')],
  ['a duplicate ID', (t) => t.transactions.push({ ...t.transactions[0] })],
  ['a missing goal', (t) => (t.goals = [])],
  ['a missing bill', (t) => (t.bills = [])],
  ['a missing payday', (t) => (t.paydays = [])],
  ['a missing balance check', (t) => (t.transactions = t.transactions.filter((tx) => tx.type !== 'balance_check'))],
  ['half of a goal purchase', (t) => t.transactions.splice(t.transactions.findIndex((tx) => tx.type === 'expense' && tx.pairId), 1)],
  ['a negative goal balance', (t) => (find(t, 'goal_in').amount = 2999)],
  ['a broken schedule', (t) => (t.bills[0].schedules[0].days = [])],
  ['an unknown currency', (t) => (t.settings[0].currency = 'nope')],
  ['a zero budget', (t) => (t.budgets[0].limit = 0)],
  ['a last export that is not a time', (t) => (t.settings[0].lastExportAt = 'yesterday')],
  ['a last change that is not a time', (t) => (t.settings[0].lastChangeAt = 'today')],
  ['a broken first day', (t) => (t.settings[0].firstUsedOn = 'soon')],
  ['a broken payday reminder', (t) => (t.settings[0].paydaySnoozedOn = 5)],
  ['a broken backup reminder', (t) => (t.settings[0].backupSnoozedUntil = 'x')],
  ['unfinished setup', (t) => (t.settings[0].onboarded = false)],
  ['a null row', (t) => t.goals.push(null)],
])('refuses %s', async (_, damage) => {
  const file = JSON.parse((await createBackup()).text)
  expect(readBackup(JSON.stringify(file)).ok).toBe(true)
  damage(file.tables)
  expect(readBackup(JSON.stringify(file))).toEqual({ ok: false, reason: 'damaged' })
})

test('a failed restore changes nothing', async () => {
  const before = await everything()
  const { data } = readBackup((await createBackup()).text)
  data.tables.goals = []
  data.tables[db.tables.at(-1).name] = [{ id: 'same' }, { id: 'same' }] // the database refuses a repeated ID
  await expect(restoreBackup(data)).rejects.toThrow('ConstraintError')
  expect(await everything()).toEqual(before)
})

test('exporting is remembered', async () => {
  await markExported()
  expect((await getSettings()).lastExportAt).toBe(Date.now())
})

test('reminds after 14 days when something changed', () => {
  const at = (day) => new Date(`${day}T09:00:00+08:00`).getTime()
  const due = (settings, today) => backupDue({ today, settings: { firstUsedOn: '2027-01-01', lastChangeAt: at('2027-01-12'), ...settings } })
  const exported = { lastExportAt: at('2027-01-10') }
  expect(due(exported, '2027-01-24')).toBe(false)
  expect(due(exported, '2027-01-25')).toBe(true)
  expect(due({ ...exported, lastChangeAt: at('2027-01-09') }, '2027-01-25')).toBe(false)
  expect(due({ ...exported, backupSnoozedUntil: '2027-02-01' }, '2027-01-31')).toBe(false)
  expect(due({ ...exported, backupSnoozedUntil: '2027-02-01' }, '2027-02-01')).toBe(true)
  expect(due({}, '2027-01-14')).toBe(false)
  expect(due({}, '2027-01-15')).toBe(true)
  expect(due({ lastChangeAt: null }, '2027-01-15')).toBe(false)
})

test('restoring replaces what was there', async () => {
  const { data } = readBackup((await createBackup()).text)
  await addTransaction({ type: 'expense', amount: 999, date: TODAY, category: 'food' })
  await restoreBackup(data)
  expect(await db.transactions.count()).toBe(7)
})

test('an unused app can be backed up and restored', async () => {
  await resetAll()
  await saveSettings({ onboarded: true }) // backups are only offered after setup
  expect(readBackup((await createBackup()).text).ok).toBe(true)
})

test('refuses a file whose own date is broken', async () => {
  const file = JSON.parse((await createBackup()).text)
  expect(readBackup(JSON.stringify({ ...file, exportedAt: 'yesterday' }))).toEqual({ ok: false, reason: 'damaged' })
})

test('a backup from before Diggy could be kept still is restored', async () => {
  const file = JSON.parse((await createBackup()).text)
  file.tables.settings[0].owlName = 'Hoot'
  delete file.tables.settings[0].diggyMoves
  const backup = readBackup(JSON.stringify(file))
  expect(backup.ok).toBe(true)
  await restoreBackup(backup.data)
  expect((await getSettings()).diggyMoves).toBe(true)
  file.tables.settings[0].diggyMoves = 'fast'
  expect(readBackup(JSON.stringify(file))).toEqual({ ok: false, reason: 'damaged' })
})

const NEXT_DAY = '2027-01-11'

test('the forest survives a backup and restore', async () => {
  await openDay(NEXT_DAY)
  await saveSettings({ setupDoneAt: 5, forestIntroSeen: true, celebratedLevel: 3, celebratedGoals: ['g'] })
  const { text } = await createBackup()
  const before = { ...(await loadAll()), settings: null }
  await resetAll()
  await restoreBackup(readBackup(text).data)
  expect({ ...(await loadAll()), settings: null }).toEqual(before)
  expect(await getSettings()).toMatchObject({ setupDoneAt: 5, forestIntroSeen: true, celebratedLevel: 3, celebratedGoals: ['g'] })
})

test('a backup from before the forest restores, and its past days are worked out', async () => {
  await saveSettings({ createdAt: 1 })
  const file = JSON.parse((await createBackup()).text)
  file.formatVersion = 1
  delete file.tables.days
  for (const name of ['setupDoneAt', 'forestIntroSeen', 'celebratedLevel', 'celebratedGoals']) delete file.tables.settings[0][name]
  const backup = readBackup(JSON.stringify(file))
  expect(backup.ok).toBe(true)
  await restoreBackup(backup.data)
  await openDay(NEXT_DAY)
  expect((await db.days.get(TODAY)).points).toBe(50)
  expect((await getSettings()).forestIntroSeen).toBe(false)
})

test.each([
  ['points', 51], ['points', '10'], ['id', 'x'], ['nothingSpent', 1], ['quests', 'all'], ['quests', [{ kind: 'dance' }]],
])('days with a bad %s are refused (%o)', async (name, value) => {
  await openDay(NEXT_DAY)
  const file = JSON.parse((await createBackup()).text)
  file.tables.days[0][name] = value
  expect(readBackup(JSON.stringify(file))).toEqual({ ok: false, reason: 'damaged' })
})

test.each([['setupDoneAt', 'x'], ['forestIntroSeen', 1], ['celebratedLevel', 0], ['celebratedGoals', 'g']])('a bad %s setting is refused', async (name, value) => {
  const file = JSON.parse((await createBackup()).text)
  file.tables.settings[0][name] = value
  expect(readBackup(JSON.stringify(file))).toEqual({ ok: false, reason: 'damaged' })
})
