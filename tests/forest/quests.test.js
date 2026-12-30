import { expect, test } from 'vitest'
import { chooseQuests, questsNow } from '../../src/forest/quests.js'
import { DAY, at, bill, data, day, goal, made, tx } from './data.js'

const semi = [{ kind: 'twice_monthly', anchor: '2027-01-09', days: [9, 24], until: null }]
const balance = tx('balance_check', 1_000_000, { id: 'c', seq: 1, ...made('2027-01-09') })
const budget = { id: 'food', limit: 1000, ...made('2027-01-01') }
const kinds = (tables) => chooseQuests(data(tables), DAY).map((q) => q.kind)
const now = (quest, tables) => questsNow([quest], data(tables), DAY)[0]

test('spending is first, then the first two that apply', () => {
  const settings = { paySchedules: semi }
  expect(kinds({ settings, bills: [bill()], transactions: [balance] })).toEqual(['record', 'payday', 'bill'])
  expect(kinds({ settings, bills: [bill()], transactions: [balance], paydays: [{ id: '2027-01-09', status: 'received', ...made('2027-01-09') }] })).toEqual(['record', 'bill', 'plant'])
  expect(kinds({})).toEqual(['record', 'start', 'plant'])
})
test('fewer are given when fewer apply', () => {
  expect(kinds({ transactions: [balance], goals: [goal()], budgets: [budget] })).toEqual(['record', 'water'])
  expect(kinds({ transactions: [balance], goals: [goal({ status: 'paused' })], budgets: [budget] })).toEqual(['record'])
})
test('a bill due in four days is not a quest yet', () => {
  expect(kinds({ transactions: [balance], goals: [goal()], budgets: [budget], bills: [bill({ schedules: [{ kind: 'once', anchor: '2027-01-14', days: [], until: null }] })] })).toEqual(['record', 'water'])
})
test('watering needs money that is safe to spend, and a goal that is not full', () => {
  const rest = { budgets: [budget] }
  const full = tx('goal_in', 10000, { goalId: 'g', ...made('2027-01-09') })
  expect(kinds({ ...rest, goals: [goal()], transactions: [{ ...balance, amount: 0 }] })).toEqual(['record'])
  expect(kinds({ ...rest, goals: [goal()], transactions: [balance, full] })).toEqual(['record'])
  expect(kinds({ ...rest, goals: [goal({ target: null })], transactions: [balance, full] })).toEqual(['record', 'water'])
})
test('an old balance and an old backup are worth checking', () => {
  const settings = { lastChangeAt: at('2027-01-09'), firstUsedOn: '2026-12-01' }
  const old = { ...balance, createdAt: at('2027-01-01') - 7 * 86_400_000 }
  expect(kinds({ settings, goals: [goal({ status: 'paused' })], budgets: [budget], transactions: [old] })).toEqual(['record', 'backup', 'check'])
})

test.each([
  ['an expense', { transactions: [tx('expense', 1)] }, true],
  ['a refund', { transactions: [tx('refund', 1)] }, true],
  ['an expense with an earlier date', { transactions: [tx('expense', 1, { date: '2027-01-02' })] }, true],
  ['saying nothing was spent', { days: [day(DAY, { nothingSpent: true })] }, true],
  ['income', { transactions: [tx('income', 1)] }, false],
  ['a bill payment', { transactions: [tx('expense', 1, { billId: 'b' })] }, false],
  ['an expense made yesterday', { transactions: [tx('expense', 1, made('2027-01-09'))] }, false],
])('the spending quest after %s', (_, tables, done) => expect(now({ kind: 'record' }, tables).done).toBe(done))

test('the payday quest is done by any answer, including "Not yet"', () => {
  const quest = { kind: 'payday', id: '2027-01-09' }
  const settings = { paySchedules: semi }
  expect(now(quest, { settings }).done).toBe(false)
  expect(now(quest, { settings: { ...settings, paydaySnoozedOn: DAY } }).done).toBe(true)
  expect(now(quest, { settings, paydays: [{ id: '2027-01-09', status: 'missed', ...made() }] }).done).toBe(true)
})
test('a bill quest is done when it is paid, skipped or stopped', () => {
  const quest = { kind: 'bill', id: 'b', dueDate: '2027-01-12' }
  expect(now(quest, { bills: [bill()] })).toMatchObject({ done: false, label: 'Get ready for Internet' })
  expect(now(quest, { bills: [bill()], transactions: [tx('expense', 1, { billId: 'b', billDueDate: '2027-01-12' })] }).done).toBe(true)
  expect(now(quest, { bills: [bill({ skipped: ['2027-01-12'] })] }).done).toBe(true)
  expect(now(quest, { bills: [bill({ stoppedOn: DAY })] }).done).toBe(true)
})
test('the watering quest follows its goal', () => {
  const quest = { kind: 'water', id: 'g' }
  expect(now(quest, { goals: [goal()] })).toMatchObject({ done: false, label: 'Water your Laptop tree' })
  expect(now(quest, { goals: [goal({ name: 'Phone' })] }).label).toBe('Water your Phone tree')
  expect(now(quest, {}).label).toBe('Add to a goal')
  expect(now(quest, { goals: [goal({ status: 'completed' })] }).label).toBe('Add to a goal')
  expect(now(quest, { goals: [goal()], transactions: [tx('goal_in', 1, { goalId: 'other' })] }).done).toBe(true)
})
test.each([
  ['start', { transactions: [tx('balance_check', 1)] }], ['check', { transactions: [tx('balance_check', 1)] }],
  ['plant', { goals: [goal(made())] }], ['budget', { budgets: [{ id: 'food', limit: 1, ...made() }] }], ['backup', { settings: { lastExportAt: at(DAY) } }],
])('the %s quest is done when it happens today', (kind, tables) => {
  expect(now({ kind }, {}).done).toBe(false)
  expect(now({ kind }, tables).done).toBe(true)
})
