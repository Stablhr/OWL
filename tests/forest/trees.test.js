import { expect, test } from 'vitest'
import { treeFor, treesOf } from '../../src/forest/trees.js'
import { goal, made, tx } from './data.js'

const put = (amount, extra) => tx('goal_in', amount, { goalId: 'g', ...extra })
const take = (amount, extra) => tx('goal_out', amount, { goalId: 'g', ...extra })

test.each([[0, 0], [999, 0], [1000, 1], [2499, 1], [2500, 2], [5000, 3], [7499, 3], [7500, 4], [9999, 4], [10000, 5]])(
  '%i of 10,000 is stage %i', (saved, stage) => expect(treeFor(goal(), saved ? [put(saved)] : []).stage).toBe(stage),
)
test('taking money out leaves the tree but not the figure', () => {
  expect(treeFor(goal(), [put(5000), take(4000, { createdAt: made().createdAt + 1 })])).toMatchObject({ stage: 3, fruit: 2, percent: 10, balance: 1000 })
})
test('deleting the record that grew it makes it smaller', () => {
  expect(treeFor(goal(), [put(1000), put(4000)]).stage).toBe(3)
  expect(treeFor(goal(), [put(1000)]).stage).toBe(1)
})
test('raising the target recalculates the size', () => expect(treeFor(goal({ target: 50000 }), [put(5000)]).stage).toBe(1))
test('a full tree has golden fruit', () => expect(treeFor(goal(), [put(10000)])).toMatchObject({ golden: true, fruit: 4, flowers: false }))

test.each([[0, 0], [1, 0], [3, 1], [7, 2], [14, 3], [29, 3], [30, 5]])('no target: added on %i days is stage %i', (count, stage) => {
  const days = Array.from({ length: count }, (_, i) => put(100, made(`2027-01-${String(i + 1).padStart(2, '0')}`)))
  expect(treeFor(goal({ target: null }), days)).toMatchObject({ stage, percent: null, fruit: 0, golden: false, flowers: true })
})
test('no target: two deposits on one day count once, by the day they were made', () => {
  const days = [put(1, { date: '2027-01-01' }), put(1, { date: '2027-01-02' }), put(1, { date: '2027-01-03' })]
  expect(treeFor(goal({ target: null }), days).stage).toBe(0)
})

test('every growing tree, by priority then age', () => {
  const goals = [
    goal({ id: '1', priority: 'low' }), goal({ id: '2', createdAt: 5 }), goal({ id: '3', createdAt: 4 }), goal({ id: '4', priority: 'high' }),
    goal({ id: '5', status: 'paused', priority: 'low', createdAt: 9 }), goal({ id: '6', status: 'archived', priority: 'high' }),
  ]
  expect(treesOf(goals, []).trees.map((t) => t.id)).toEqual(['4', '3', '2', '5', '1'])
})
test('the grove keeps goals once completed, and older archived ones that reached their target', () => {
  const goals = [
    goal({ id: 'done', status: 'completed', target: null }), goal({ id: 'kept', status: 'archived', target: null, completedAt: 5 }),
    goal({ id: 'g', status: 'archived' }), goal({ id: 'left', status: 'archived' }),
  ]
  const { grove, trees } = treesOf(goals, [put(10000), take(10000, { createdAt: made().createdAt + 1 })])
  expect(grove.map((t) => t.id)).toEqual(['done', 'kept', 'g'])
  expect(trees).toEqual([])
})

test('buying with an earlier date does not cut a finished tree down, or lose it from Finished', () => {
  const moves = [
    tx('goal_in', 10000, { goalId: 'g', date: '2027-01-10', createdAt: 1 }),
    tx('goal_out', 10000, { goalId: 'g', date: '2027-01-09', createdAt: 2, pairId: 'p' }),
  ]
  expect(treesOf([goal()], moves).trees[0]).toMatchObject({ stage: 5, golden: true })
  expect(treesOf([goal({ status: 'archived' })], moves).grove).toHaveLength(1)
})
