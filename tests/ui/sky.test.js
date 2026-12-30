import { expect, test } from 'vitest'
import { appearanceFor, partOfDay } from '../../src/ui/sky.js'

test.each([
  [0, 'evening'], [4, 'evening'], [5, 'morning'], [11, 'morning'], [12, 'afternoon'], [17, 'afternoon'], [18, 'evening'], [23, 'evening'],
])('%i:00 is %s', (hour, part) => expect(partOfDay(hour)).toBe(part))

test.each([
  ['time', 8, true, 'light', 'morning'], ['time', 13, true, 'light', 'afternoon'], ['time', 20, false, 'dark', 'evening'], ['time', 4, false, 'dark', 'evening'],
  ['light', 8, true, 'light', 'morning'], ['light', 20, true, 'light', 'afternoon'], ['light', 3, true, 'light', 'afternoon'],
  ['dark', 12, false, 'dark', 'evening'],
  ['system', 9, false, 'light', 'morning'], ['system', 22, false, 'light', 'afternoon'], ['system', 9, true, 'dark', 'evening'],
])('%s at %i:00, device dark %s: %s cards, %s forest', (choice, hour, deviceIsDark, theme, sky) =>
  expect(appearanceFor(choice, partOfDay(hour), deviceIsDark)).toEqual({ theme, sky }))
