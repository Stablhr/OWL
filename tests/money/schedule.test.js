import { expect, test } from 'vitest'
import {
  changeSchedule, nextPayday, occurrences, unansweredPaydays, unpaidDueDates,
} from '../../src/money/schedule.js'

const twice = { kind: 'twice_monthly', anchor: '2027-01-15', days: [15, 30], until: null }
const monthly = (day, anchor) => ({ kind: 'monthly', anchor, days: [day], until: null })

test('twice a month clamps in February', () =>
  expect(occurrences(twice, '2027-01-01', '2027-02-28'))
    .toEqual(['2027-01-15', '2027-01-30', '2027-02-15', '2027-02-28']))
test('day 31 returns after a short month', () =>
  expect(occurrences(monthly(31, '2027-01-31'), '2027-01-01', '2027-04-30'))
    .toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']))
test('biweekly counts from its anchor', () =>
  expect(occurrences({ kind: 'biweekly', anchor: '2027-01-08', until: null }, '2027-01-09', '2027-02-05'))
    .toEqual(['2027-01-22', '2027-02-05']))
test('yearly Feb 29 becomes Feb 28', () =>
  expect(occurrences({ kind: 'yearly', anchor: '2028-02-29', until: null }, '2029-01-01', '2029-12-31'))
    .toEqual(['2029-02-28']))
test('next payday is after today and skips one confirmed early', () => {
  expect(nextPayday([twice], new Set(), '2027-01-15')).toBe('2027-01-30')
  expect(nextPayday([twice], new Set(['2027-01-30']), '2027-01-28')).toBe('2027-02-15')
})
test('lists missed paydays oldest first', () =>
  expect(unansweredPaydays([twice], new Set(), '2027-01-30')).toEqual(['2027-01-15', '2027-01-30']))
test('bill keeps overdue dates, drops paid and skipped', () => {
  const bill = { schedules: [monthly(5, '2027-01-05')], skipped: ['2027-02-05'], stoppedOn: null }
  expect(unpaidDueDates(bill, new Set(['2027-01-05']), '2027-04-10')).toEqual(['2027-03-05', '2027-04-05'])
})
test('stopped bill keeps only dates up to the stop', () => {
  const bill = { schedules: [monthly(5, '2027-01-05')], skipped: [], stoppedOn: '2027-01-20' }
  expect(unpaidDueDates(bill, new Set(), '2027-04-10')).toEqual(['2027-01-05'])
})
test('schedule change keeps overdue, replaces upcoming', () => {
  const schedules = changeSchedule([monthly(5, '2027-01-05')], monthly(10, '2027-02-10'), '2027-01-20', null)
  expect(unpaidDueDates({ schedules, skipped: [], stoppedOn: null }, new Set(), '2027-03-31'))
    .toEqual(['2027-01-05', '2027-02-10', '2027-03-10'])
})
test('new date cannot repeat a settled one', () =>
  expect(() => changeSchedule([monthly(5, '2027-01-05')], monthly(3, '2027-02-03'), '2027-01-20', '2027-02-05'))
    .toThrow('date_already_settled'))

test('irregular pay has no dates', () => {
  const irregular = { kind: 'irregular', anchor: null, until: null }
  expect(occurrences(irregular, '2027-01-01', '2027-12-31')).toEqual([])
  expect(nextPayday([irregular], new Set(), '2027-01-01')).toBeNull()
})
test('weekly and one-time dates', () => {
  const weekly = { kind: 'weekly', anchor: '2027-01-01', until: null }
  expect(occurrences(weekly, '2027-01-02', '2027-01-15')).toEqual(['2027-01-08', '2027-01-15'])
  const once = { kind: 'once', anchor: '2027-01-10', until: null }
  expect(occurrences(once, '2027-01-01', '2027-01-31')).toEqual(['2027-01-10'])
  expect(occurrences(once, '2027-01-11', '2027-01-31')).toEqual([])
})
test('days 30 and 31 give one payday in February', () =>
  expect(occurrences({ ...twice, days: [30, 31] }, '2027-02-01', '2027-02-28')).toEqual(['2027-02-28']))
test('pay schedule change takes over from the new payday', () => {
  const schedules = changeSchedule([twice], monthly(28, '2027-02-28'), '2027-01-20', '2027-01-15')
  expect(nextPayday(schedules, new Set(['2027-01-15']), '2027-01-20')).toBe('2027-02-28')
})
test('changing to irregular ends the old schedule', () => {
  const schedules = changeSchedule([twice], { kind: 'irregular', anchor: null, until: null }, '2027-01-20', null)
  expect(nextPayday(schedules, new Set(), '2027-01-20')).toBeNull()
})

test('finds the next payday even when several were confirmed early', () =>
  expect(nextPayday([monthly(15, '2027-01-15')], new Set(['2027-01-15', '2027-02-15']), '2027-01-10')).toBe('2027-03-15'))
test('a changed schedule is saved with every part a backup needs', () =>
  expect(changeSchedule([twice], { kind: 'weekly', anchor: '2027-02-05' }, '2027-01-20', null).at(-1))
    .toEqual({ kind: 'weekly', anchor: '2027-02-05', days: [], until: null }))
