import { expect, test } from 'vitest'
import { mapFor } from '../../src/forest/map.js'
import { goal, made, tx } from './data.js'

const put = (amount, extra) => tx('goal_in', amount, { goalId: 'g', ...extra })
const take = (amount, extra) => tx('goal_out', amount, { goalId: 'g', ...extra })
const onDays = (count) => Array.from({ length: count }, (_, i) => put(100, made(`2027-01-${String(i + 1).padStart(2, '0')}`)))

test.each([
  [0, 0, 0, 2500], [2499, 0.2499, 0, 1], [2500, 0.25, 1, 2500], [5000, 0.5, 2, 2500], [9999, 0.9999, 3, 1],
])('%i saved: place %d, %i stops, %i to the next', (saved, place, reached, amount) =>
  expect(mapFor(goal(), saved ? [put(saved)] : [])).toMatchObject({ place, reached, toNext: { amount } }))

test('at or past the target he stands at the tree', () => {
  for (const saved of [10000, 14000]) expect(mapFor(goal(), [put(saved)])).toMatchObject({ place: 1, reached: 4, toNext: null })
})
test('money moved out: he stands further back, the stops stay, and the next one is ahead of him', () => {
  const moves = [put(6000), take(5000, { createdAt: made().createdAt + 1 })]
  expect(mapFor(goal(), moves)).toMatchObject({ place: 0.1, reached: 2, toNext: { amount: 1500 } })
})
test('a raised target moves him and the stops', () =>
  expect(mapFor(goal({ target: 50000 }), [put(5000)])).toMatchObject({ place: 0.1, reached: 0, toNext: { amount: 7500 } }))
test('a target that does not divide by four rounds the amount up', () =>
  expect(mapFor(goal({ target: 10001 }), []).toNext).toEqual({ amount: 2501 }))
test('labels are percents, or days without a target', () => {
  expect(mapFor(goal(), []).stops.map((s) => s.label)).toEqual(['25%', '50%', '75%', '100%'])
  expect(mapFor(goal({ target: null }), []).stops.map((s) => s.label)).toEqual(['3 days', '7 days', '14 days', '30 days'])
})
test.each([[0, 0, 0, 3], [3, 0.25, 1, 4], [5, 0.375, 1, 2], [7, 0.5, 2, 7], [22, 0.875, 3, 8]])(
  'no target, %i days: place %d, %i stops, %i days to the next', (count, place, reached, days) =>
    expect(mapFor(goal({ target: null }), onDays(count))).toMatchObject({ place, reached, toNext: { days } }))
test('no target: from 30 days on he is at the tree', () =>
  expect(mapFor(goal({ target: null }), onDays(31))).toMatchObject({ place: 1, reached: 4, toNext: null }))
test("other goals' money does not count", () =>
  expect(mapFor(goal(), [put(5000, { goalId: 'other' })])).toMatchObject({ place: 0, reached: 0 }))
