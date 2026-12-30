import { expect, test } from 'vitest'
import { changesBetween } from '../../src/forest/changes.js'

const NONE = { points: 0, fruit: null }
const tree = (fruit, extra = {}) => ({ id: 'g', name: 'Laptop', fruit, golden: false, ...extra })
const forest = (points, trees = [], today = '2027-01-10') => ({ today, points: { today: points, total: points }, trees })

test('points gained; a loss or a new day is not a gain', () => {
  expect(changesBetween(forest(10), forest(30))).toEqual({ points: 20, fruit: null })
  expect(changesBetween(forest(30), forest(10))).toEqual(NONE)
  expect(changesBetween(forest(0, [], '2027-01-09'), forest(10))).toEqual(NONE)
  expect(changesBetween(undefined, forest(10))).toEqual(NONE)
  expect(changesBetween(forest(10), undefined)).toEqual(NONE)
})
test('a new fruit is named with its count; reaching full is left to the celebration', () => {
  expect(changesBetween(forest(0, [tree(1)]), forest(0, [tree(2)])).fruit).toEqual({ name: 'Laptop', count: 2 })
  expect(changesBetween(forest(0, [tree(3)]), forest(0, [tree(4, { golden: true })])).fruit).toBe(null)
  expect(changesBetween(forest(0, [tree(2)]), forest(0, [tree(1)])).fruit).toBe(null)
  expect(changesBetween(forest(0), forest(0, [tree(2)])).fruit).toBe(null) // not seen growing
})
