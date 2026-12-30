import { expect, test } from 'vitest'
import { requiredPace } from '../../src/money/goals.js'

test('goal pace', () => {
  const goal = { target: 100000, targetDate: '2027-01-31', status: 'active' }
  expect(requiredPace(goal, 40000, '2027-01-01')).toEqual({ perDay: 2000, perWeek: 14000, perMonth: 60000 })
  expect(requiredPace(goal, 40000, '2027-02-01')).toBe('overdue')
  expect(requiredPace({ ...goal, status: 'paused' }, 40000, '2027-01-01')).toBeNull()
  expect(requiredPace(goal, 100000, '2027-02-01')).toBeNull()
})

test('pace rounds up, and never asks for more than what is left', () => {
  const goal = { target: 1000, targetDate: '2027-01-04', status: 'active' }
  expect(requiredPace(goal, 0, '2027-01-01')).toEqual({ perDay: 334, perWeek: 1000, perMonth: 1000 })
  expect(requiredPace(goal, 0, '2027-01-04')).toEqual({ perDay: 1000, perWeek: 1000, perMonth: 1000 })
})
test('no target or date means no pace', () => {
  expect(requiredPace({ target: null, targetDate: '2027-01-31', status: 'active' }, 0, '2027-01-01')).toBeNull()
  expect(requiredPace({ target: 1000, targetDate: null, status: 'active' }, 0, '2027-01-01')).toBeNull()
})
