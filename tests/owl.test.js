import { expect, test } from 'vitest'
import { moodFor } from '../src/owl/mood.js'

test.each([
  [{ onboarding: true, justSaved: true, shortfall: true }, 'thinking'],
  [{ justSaved: true, shortfall: true, budgetLevel: 'over' }, 'happy'],
  [{ shortfall: true }, 'concerned'],
  [{ budgetLevel: 'near' }, 'concerned'],
  [{ budgetLevel: 'over' }, 'concerned'],
  [{ budgetLevel: 'ok' }, 'resting'],
  [{}, 'resting'],
])('%o is %s', (state, mood) => expect(moodFor(state)).toBe(mood))
