import { expect, test } from 'vitest'
import { linesFor } from '../../src/forest/speech.js'
import { treesOf } from '../../src/forest/trees.js'
import { DAY, bill, data, goal, made, tx } from './data.js'

const money = (minor) => `₱${(minor / 100).toLocaleString('en')}`
const lines = (tables, quests = []) => {
  const all = data(tables)
  return linesFor(all, { quests, trees: treesOf(all.goals, all.transactions).trees, today: DAY, money })
}
const balance = (amount) => tx('balance_check', amount, { id: 'c', seq: 1, ...made('2027-01-09') })
const pay = (day) => [{ kind: 'monthly', anchor: `2027-01-${day}`, days: [day], until: null }]
const once = (anchor) => bill({ schedules: [{ kind: 'once', anchor, days: [], until: null }] })

test('late pay is asked about once', () => {
  expect(lines({ settings: { paySchedules: pay('09') } })[0]).toBe('Did your pay arrive?')
  expect(lines({ settings: { paySchedules: pay('09'), paydaySnoozedOn: DAY } })[0]).not.toBe('Did your pay arrive?')
})
test('being short says how much and until when', () => {
  const tables = { transactions: [balance(370000)], bills: [once('2027-01-14')] }
  expect(lines({ ...tables, settings: { paySchedules: pay('15') } })[0]).toBe("We're ₱800 short until Jan 15. Let's look at the bills.")
  expect(lines(tables)[0]).toBe("We're ₱800 short for the next 30 days. Let's look at the bills.")
})
test.each([
  ['2027-01-08', 'Internet was due Jan 8.'], ['2027-01-10', 'Internet is due today. ₱4,500.'],
  ['2027-01-11', 'Internet is due tomorrow. ₱4,500.'], ['2027-01-13', 'Internet is due Wednesday. ₱4,500.'],
])('a bill due %s', (due, line) => expect(lines({ transactions: [balance(9_000_000)], bills: [once(due)] })[0]).toBe(line))

test('a budget near or over its limit', () => {
  const spent = (amount) => ({ transactions: [balance(9_000_000), tx('expense', amount, { category: 'food' })], budgets: [{ id: 'food', limit: 100000, ...made('2027-01-01') }] })
  expect(lines(spent(80000))[0]).toBe('₱200 left for Food this month.')
  expect(lines(spent(130000))[0]).toBe('₱300 over for Food this month.')
})
test('all quests done', () => {
  expect(lines({}, [{ done: true }])[0]).toBe('All done for today. See you tomorrow!')
  expect(lines({}, [{ done: true }, { done: false }])[0]).not.toContain('All done')
})
test('a goal close to its next fruit', () => {
  const saved = (amount) => ({ goals: [goal({ target: 1_000_000 })], transactions: [balance(9_000_000), tx('goal_in', amount, { goalId: 'g' })] })
  expect(lines(saved(450000))[0]).toBe('₱500 more and your Laptop tree gets a fruit.')
  expect(lines(saved(950000))[0]).toBe('₱500 more and your Laptop tree is full.')
  expect(lines(saved(440000))[0]).not.toContain('Laptop')
})
test('otherwise, the days to payday', () => {
  const settings = { paySchedules: pay('19') }
  expect(lines({ settings, transactions: [balance(450000)] })).toEqual(['9 days to payday. About ₱500 a day.'])
  expect(lines({ settings, transactions: [balance(0)] })).toEqual(['9 days to payday.'])
  expect(lines({ settings: { paySchedules: pay('11') }, transactions: [balance(0)] })).toEqual(['Payday is tomorrow.'])
  expect(lines({ transactions: [balance(1_500_000)] })).toEqual(['About ₱500 a day for the next 30 days.'])
  expect(lines({})).toEqual(['Tell me how much you have and I can help.'])
})
test('at most three', () => {
  const settings = { paySchedules: pay('09') }
  expect(lines({ settings, transactions: [balance(100)], bills: [once('2027-01-08'), once('2027-01-12')] }, [{ done: true }])).toHaveLength(3)
})
