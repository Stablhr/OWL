import { expect, test } from 'vitest'
import { addDays, dayInMonth, daysBetween, localDate, periodRange } from '../../src/money/dates.js'

test('uses the local day just after midnight', () =>
  expect(localDate(new Date('2026-12-30T16:30:00Z'))).toBe('2026-12-31'))
test('crosses a year', () => expect(addDays('2026-12-30', 3)).toBe('2027-01-02'))
test('goes back across a month', () => expect(addDays('2027-03-01', -1)).toBe('2027-02-28'))
test('counts days', () => expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3))
test('clamps to the end of the month', () => {
  expect(dayInMonth(2027, 2, 30)).toBe('2027-02-28')
  expect(dayInMonth(2028, 2, 30)).toBe('2028-02-29')
  expect(dayInMonth(2027, 1, 15)).toBe('2027-01-15')
})
test('week starts Monday', () => {
  expect(periodRange('weekly', '2027-01-03')).toEqual({ start: '2026-12-28', end: '2027-01-03' })
  expect(periodRange('weekly', '2027-01-04')).toEqual({ start: '2027-01-04', end: '2027-01-10' })
})
test('month is the calendar month', () =>
  expect(periodRange('monthly', '2027-02-10')).toEqual({ start: '2027-02-01', end: '2027-02-28' }))
