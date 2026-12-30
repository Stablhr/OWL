import { expect, test } from 'vitest'
import { ACTS, interrupts } from '../src/owl/acts.js'
import { moodFor } from '../src/owl/mood.js'

test.each([
  [{ shortfall: true }, 'concerned'],
  [{ budgetLevel: 'near' }, 'concerned'],
  [{ budgetLevel: 'over' }, 'concerned'],
  [{ budgetLevel: 'ok' }, 'resting'],
  [{}, 'resting'],
])('%o is %s', (state, mood) => expect(moodFor(state)).toBe(mood))

test('a small reaction never cuts a bigger one short', () => {
  expect(interrupts('tap', 'party')).toBe(false)
  expect(interrupts('type', 'oops')).toBe(false)
  expect(interrupts('oops', 'type')).toBe(true)
  expect(interrupts('party', 'party')).toBe(true)
  expect(interrupts('tap', 'asleep')).toBe(true)
  expect(interrupts('tap', 'hello')).toBe(false) // the tap that opens a form must not cut off his wave
  expect(interrupts('tap', null)).toBe(true)
})

test('every reaction ends on its own, except sleep', () => {
  for (const [name, { ms }] of Object.entries(ACTS)) if (name !== 'asleep') expect(ms).toBeLessThanOrEqual(1500)
})
