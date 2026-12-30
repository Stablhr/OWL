import { expect, test } from 'vitest'
import { lanternsOf } from '../../src/forest/lanterns.js'
import { DAY, bill, tx } from './data.js'

const weekly = (extra) => bill({ schedules: [{ kind: 'weekly', anchor: '2026-12-25', days: [], until: null }], ...extra })
const pay = (billDueDate, billId = 'b') => tx('expense', 100, { billId, billDueDate })
const short = (list) => list.map((l) => `${l.dueDate.slice(5)}${l.paid ? ' paid' : ''}`)

test('a weekly bill has one for each due date this month, lit when paid', () => {
  expect(short(lanternsOf([weekly()], [pay('2027-01-01')], DAY))).toEqual(['01-08', '01-15', '01-22', '01-29', '01-01 paid'])
})
test('skipped dates have none', () => expect(short(lanternsOf([weekly({ skipped: ['2027-01-08', '2027-01-15'] })], [], DAY))).toEqual(['01-01', '01-22', '01-29']))
test('unpaid come first, then the latest paid', () => {
  const list = lanternsOf([weekly(), weekly({ id: 'c' })], [pay('2027-01-01'), pay('2027-01-08'), pay('2027-01-15'), pay('2027-01-22'), pay('2027-01-01', 'c')], DAY)
  expect(short(list)).toEqual(['01-08', '01-15', '01-22', '01-29', '01-29', '01-22 paid', '01-15 paid', '01-08 paid', '01-01 paid', '01-01 paid'])
})
