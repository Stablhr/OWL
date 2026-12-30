import { expect, test } from 'vitest'
import { LEVEL_ADDS, levelFor } from '../../src/forest/levels.js'

test.each([[0, 1], [49, 1], [50, 2], [149, 2], [150, 3], [299, 3], [300, 4], [500, 5], [2249, 9], [2250, 10]])(
  '%i points is level %i', (points, level) => expect(levelFor(points).number).toBe(level),
)
test.each([[0, 'New Sprout'], [50, 'New Sprout'], [150, 'Forest Friend'], [750, 'Path Finder'], [2250, 'Tree Keeper'], [5250, 'Canopy Guide'], [9500, 'Forest Guardian'], [99_999, 'Forest Guardian']])(
  'at %i points the name is %s', (points, name) => expect(levelFor(points).name).toBe(name),
)
test('shows how far into the level someone is', () => expect(levelFor(170)).toMatchObject({ number: 3, into: 20, needed: 150 }))
test('level 7 adds a family of ducks', () => expect(LEVEL_ADDS[7]).toBe('a family of ducks'))
