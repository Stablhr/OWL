import { expect, test } from 'vitest'
import { addMonths, monthOf } from '../../src/money/calendar.js'
import { periodRange } from '../../src/money/dates.js'
import { periodTotals } from '../../src/money/ledger.js'
import { shortAmount } from '../../src/ui/format.js'
import { tx } from '../tx.js'

const day = (list, date = '2027-01-05') => monthOf(list, date.slice(0, 7)).days.find((d) => d.date === date)

test('spent is expenses minus refunds, on their own date', () => {
  expect(day([tx('expense', 25000), tx('refund', 5000)])).toEqual({ date: '2027-01-05', spent: 20000, saved: 0 })
  expect(day([tx('refund', 5000)]).spent).toBe(-5000)
  expect(day([tx('expense', 25000, { createdAt: Date.UTC(2027, 0, 9) })]).spent).toBe(25000)
})
test('saved is money added minus money moved back', () => {
  expect(day([tx('goal_in', 30000), tx('goal_out', 10000)]).saved).toBe(20000)
  expect(day([tx('goal_out', 10000)]).saved).toBe(-10000)
})
test('buying with goal money is spending, and leaves saved alone', () => {
  expect(day([tx('goal_in', 30000), tx('expense', 20000, { pairId: 'p' }), tx('goal_out', 20000, { pairId: 'p' })])).toMatchObject({ spent: 20000, saved: 30000 })
})
test('income and balance checks count as neither', () => expect(day([tx('income', 100), tx('balance_check', 100)])).toMatchObject({ spent: 0, saved: 0 }))
test('the month adds up its days, and spending matches the total on Home', () => {
  const list = [tx('expense', 100, { date: '2027-01-01' }), tx('expense', 200, { date: '2027-01-31' }), tx('refund', 50), tx('expense', 999, { date: '2027-02-01' }), tx('goal_in', 70)]
  const { spent, saved } = monthOf(list, '2027-01')
  expect({ spent, saved }).toEqual({ spent: 250, saved: 70 })
  expect(spent).toBe(periodTotals(list, periodRange('monthly', '2027-01-15')).spent)
})
test.each([['2027-01', 31, 4], ['2027-02', 28, 0], ['2028-02', 29, 1], ['2027-08', 31, 6]])('%s has %i days after %i blanks', (month, days, blanks) => {
  const result = monthOf([], month)
  expect(result.days).toHaveLength(days)
  expect(result.blanks).toBe(blanks)
})
test('months roll over the year', () => expect([addMonths('2027-01', -1), addMonths('2026-12', 1), addMonths('2027-03', 0)]).toEqual(['2026-12', '2027-01', '2027-03']))
test.each([[25000, 'PHP', '250'], [40, 'PHP', '<1'], [9999900, 'PHP', '99,999'], [9999960, 'PHP', '100K'], [12000000, 'PHP', '120K'], [125000000, 'PHP', '1.3M'], [250, 'JPY', '250']])(
  '%i in %s is short for %s', (minor, currency, text) => expect(shortAmount(minor, currency)).toBe(text),
)
