# New forest look, 1.1.0: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Owllet looks like the approved drawings: a large Diggy in a forest that follows the time of day, with a calendar, a Forest page, quests and celebrations.

**Architecture:** One hook sets `data-theme` (cards) and `data-sky` (forest) on the page, and CSS variables do the rest. The calendar is a pure function over existing records. The scene's frame (drawing, level additions, fireflies, pausing) is shared by Home and Forest, which each place Diggy, trees and signs on it.

**Tech Stack:** React 19, Vite, JavaScript, Tailwind 4, React Router, Dexie 4, SVG and CSS. Tests: Vitest, Playwright, axe. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-31-forest-look-design.md`, sections "Release 1.1.0" and "For all three". It builds on `2026-12-30-living-forest-design.md`, which still rules points, quests, speech and celebrations. Read both. Their tables and exact wording are not repeated here.

This plan replaces tasks 7 to 10 of `2026-12-31-living-forest.md`. Tasks 1 to 6 of that plan are built.

## Global Constraints

- No amount, date or balance of a record changes. No new table and no new backup format.
- Current users keep their appearance setting, including those on "Same as device".
- Drawings in `docs/superpowers/specs/2026-12-31-forest-look/` set the style. Where they differ from the spec, the spec wins.
- Text and signs always sit on a solid plate. Green means saved. Nothing about a day is marked good or bad.
- Only `transform` and `opacity` are animated. Nothing changes place with reduced motion or Diggy "Still". Nothing moves off screen.
- WCAG AA in every appearance, touch areas at least 44 px, usable at 200% text and at 320 px wide.
- At 360 × 640 the Safe to spend figure ends at least 72 px above the bottom bar.
- JS + CSS stay under 205 KB compressed (171.14 KB before Task 1).
- Work on `development`, one Conventional Commit per task, no Claude attribution. No push, merge, release or online address without the owner's yes.
- Do not build while Playwright runs. iPhone tests use one worker.

## Review Focus

1. **App left open across 6 pm or midnight with a half-filled form:** colors change, the form keeps its text and focus. (Task 1)
2. **Current user updates:** same appearance as before, and old addresses such as `/transactions?category=food` still work. (Tasks 1 and 6)
3. **Months that do not fit the pattern:** goal purchases, refunds above spending, money moved back, a currency without cents, February, a month starting on Sunday. (Task 4)
4. **iPhone in Safari choosing "I have a backup file" at once:** still sees the install advice first, so records do not land in Safari by accident. (Task 7)
5. **Undo after a level up, and deleting a goal whose quest is showing:** points fall back, the level is not celebrated twice, the quest still reads correctly. (Tasks 8 and 9)

## Sky colors

From the approved drawings. In the afternoon, trees keep the colors built into `Tree.jsx`.

```css
[data-sky='morning']{--scene-sky:#bfe3dc;--scene-glow:#dcf0dd;--scene-sun:#fff4c2;--scene-far:#a9d0ae;--scene-hill:#9cc873;--scene-ground:#6fa653;--scene-path:#f0ddaa;--scene-fern:#5c9a5e;--scene-leaf:#4a8a58;--scene-leaf-dark:#2f6b4a;--scene-leaf-deep:#24563d;--tree-dark:#4c7a35;--tree-mid:#6e963d;--tree-light:#a3bd4a}
[data-sky='afternoon']{--scene-sky:#f0b45c;--scene-glow:#f6cb7c;--scene-sun:#ffe9a8;--scene-far:#d6b257;--scene-hill:#a9a746;--scene-ground:#6f8a3a;--scene-path:#eccb85;--scene-fern:#5f7f3a;--scene-leaf:#4d7038;--scene-leaf-dark:#355a34;--scene-leaf-deep:#26472d}
[data-sky='evening']{--scene-sky:#1f3350;--scene-glow:#2f4768;--scene-sun:#8f9bc0;--scene-far:#284a5c;--scene-hill:#2f5c46;--scene-ground:#214a35;--scene-path:#8b7a5c;--scene-fern:#285039;--scene-leaf:#1f4634;--scene-leaf-dark:#173728;--scene-leaf-deep:#0e251b;--tree-dark:#2f6140;--tree-mid:#447a48;--tree-light:#6a9a50}
```

## Files

```
src/ui/       sky.js (new: times, appearance, useSky)   Tabs.jsx  AppearanceChoices.jsx (new)
              Page.jsx  Shell.jsx  EmptyState.jsx  Toast.jsx  Sheet.jsx  format.js (changed)
src/forest/   Fireflies.jsx  SceneFrame.jsx  QuestCard.jsx  changes.js  Celebration.jsx (new)
              ForestScene.jsx (Home's stage)  trees.js  lanterns.js  levels.js  buildForest.js (changed)
src/money/    calendar.js (new)
src/pages/    Calendar.jsx  Forest.jsx (new)   Home  Transactions  Goals  Plan  Settings  Onboarding (changed)
src/forms/    TransactionForm.jsx (changed)    src/data/onboarding.js  src/index.css  src/App.jsx (changed)
tests/        ui/sky.test.js  money/calendar.test.js  forest/changes.test.js
              e2e/appearance.spec.js  calendar.spec.js  forest-page.spec.js  quests.spec.js
```

---

### Task 1: Time of day and appearance

**Files:** Create `src/ui/sky.js`, `src/ui/AppearanceChoices.jsx`, `tests/ui/sky.test.js`, `tests/e2e/appearance.spec.js`. Modify `src/App.jsx` (`useTheme` goes), `src/index.css`, `src/pages/Settings.jsx`, `src/pages/Home.jsx`, `src/data/onboarding.js`.

**Produces:**
- `partOfDay(hour) → 'morning' | 'afternoon' | 'evening'`
- `appearanceFor(theme, hour, deviceIsDark) → { theme: 'light' | 'dark', sky }`, where the saved `theme` may now also be `'time'`
- `usePartOfDay()`, refreshed at 5:00, 12:00 and 18:00 and when the app comes back, the way `useToday` does it
- `useSky(theme)`, which sets `data-theme` and `data-sky` on `<html>`

- [ ] **Step 1: Failing tests**

```js
// sky.test.js
test.each([[0, 'evening'], [4, 'evening'], [5, 'morning'], [11, 'morning'], [12, 'afternoon'], [17, 'afternoon'], [18, 'evening'], [23, 'evening']])
test.each([ // theme, hour, deviceIsDark → theme, sky
  ['time', 8, true, 'light', 'morning'], ['time', 13, true, 'light', 'afternoon'], ['time', 20, false, 'dark', 'evening'],
  ['light', 8, true, 'light', 'morning'], ['light', 20, true, 'light', 'afternoon'], ['light', 3, true, 'light', 'afternoon'],
  ['dark', 12, false, 'dark', 'evening'],
  ['system', 9, false, 'light', 'morning'], ['system', 22, false, 'light', 'afternoon'], ['system', 9, true, 'dark', 'evening'],
])
// appearance.spec.js
test('someone new gets Time of day, on the first screen and after setup')
test('someone on "Same as device" keeps it after updating')
test('at 6 pm the colors change while an expense form keeps its text and focus')   // clock from 17:59 to 18:01
test('coming back after hours in the background shows the right time')
test('each appearance can be chosen by keyboard, and stays after reopening')
test('2 am says "Good evening"')
```

- [ ] **Step 2:** Run `npx vitest run tests/ui/sky.test.js` and the new spec on android → FAIL.
- [ ] **Step 3:** Implement. `DEFAULTS.theme` stays `'system'`, so an old row is never reinterpreted; `completeOnboarding` saves `theme: 'time'`, and `App` calls `useSky(onboarded ? theme : 'time')`. Scene and tree variables move from `[data-theme='dark'] .forest` to `[data-sky='morning']`, `[data-sky='afternoon']`, `[data-sky='evening']`, usable on any element, with the values under "Sky colors" below. `AppearanceChoices({ value, onChange })` is a radio group of four cards, two across, each holding a small `JungleScene` with its own `data-sky` and a still Diggy; the split cards show two. Labels: Time of day, Light, Dark, Same as device. Below it, the three times in words.
- [ ] **Step 4:** Run the same, plus `settings accessibility home` on android → PASS.
- [ ] **Step 5:** Commit: `feat: follow the time of day and choose an appearance`

### Task 2: Fireflies

**Files:** Create `src/forest/Fireflies.jsx`. Modify `src/index.css`, `src/ui/Shell.jsx`, `src/forest/ForestScene.jsx`, `src/forest/levels.js`. Test `tests/e2e/appearance.spec.js`, `tests/forest/levels.test.js`.

**Produces:** `Fireflies({ count, edges })`: decorative, `aria-hidden`, no pointer events, fixed places. Shown by CSS only under `[data-sky='evening']`.

- [ ] **Step 1: Failing tests**

```js
test('the evening forest has 14 fireflies, and the morning none')
test('in dark, 6 dim ones stay within 12 px of the page edges and behind the cards')
test('they glow in place with reduced motion and when Diggy is Still')   // no running animation changes transform; none at all with reduced motion
test('they stop when the forest is off screen')
test('level 7 adds a family of ducks')   // LEVEL_ADDS[7]
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement as small elements with one drifting and one glowing keyframe, offset by negative delays. The glow is a radial gradient, not a shadow or blur, to stay cheap. With reduced motion they are lit and still, so the existing "nothing keeps moving" test holds. Replace level 7's drawing with a duck and three ducklings on the pond.
- [ ] **Step 4:** Run `appearance accessibility forest` on android → PASS.
- [ ] **Step 5:** Commit: `feat: add fireflies to the evening forest`

### Task 3: Home with a large Diggy

**Files:** Create `src/forest/SceneFrame.jsx`. Modify `src/forest/ForestScene.jsx`, `trees.js`, `lanterns.js`, `buildForest.js`, `src/pages/Home.jsx`, `src/index.css`. Test `tests/forest/trees.test.js`, `lanterns.test.js`, `tests/e2e/forest.spec.js`.

**Produces:**
- `SceneFrame({ label, children, className })`: the drawing, level additions, fireflies, `data-still` and `data-paused`
- `forest.trees` and `forest.lanterns` now hold all of them; each view decides how many to draw. `moreTrees` goes.
- `TreeLink({ tree, className, style })` and `SpeechBubble`, both reused by Task 5

- [ ] **Step 1:** Change the tests to the new layout, and watch them fail

```js
test('treesOf returns every growing tree by priority then age')
test('lanternsOf returns every due date this month')
test('Diggy stands in the middle, 160 to 180 px wide at 360 px')
test('one goal stands on the left; two stand on both sides; five show two and "and 3 more", which opens Forest')
test('with no goals, the soil opens the new goal form')
test('the figure ends at least 72 px above the bottom bar at 360 by 640')
test('nothing overlaps Diggy, his words or a sign at 320, 360, 412 and 768 px, with long names and every level addition')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement to the drawing "times.png": plates top left, bubble above Diggy with its tail pointing at him, trees at both sides. Move lanterns and grove out of Home. Replace the additions so none stands behind Diggy or a sign. "and 3 more" may point at `/forest` before Task 5 exists; the router sends it Home until then.
- [ ] **Step 4:** Look at screenshots in all three times at 320, 360, 412 and 1,280 px. Expected: matches the drawing, nothing cut off.
- [ ] **Step 5:** Run `forest home diggy accessibility shell` on both projects → PASS.
- [ ] **Step 6:** Commit: `feat: put Diggy in the middle of Home`

### Task 4: Calendar

**Files:** Create `src/money/calendar.js`, `src/pages/Calendar.jsx`, `tests/money/calendar.test.js`, `tests/e2e/calendar.spec.js`. Modify `src/ui/format.js`, `src/forms/TransactionForm.jsx`, `src/App.jsx` (route `/calendar`).

**Produces:**
- `monthOf(transactions, month) → { days: [{ date, spent, saved }], blanks, spent, saved }`; `month` is `'2027-01'`, `blanks` is the empty places before day 1 with Monday first
- `addMonths(month, n) → month`
- `shortAmount(minor, currency) → string` in `format.js`
- `TransactionForm({ date })`, a starting date that behaves exactly as if it had been typed

- [ ] **Step 1: Failing tests**

```js
// calendar.test.js, amounts in centavos
test('spent is expenses minus refunds on their own date', …)       // 25000 expense, 5000 refund → 20000; refund alone → -5000
test('saved is money added minus money moved back', …)             // +30000 -10000 → 20000; -10000 alone → -10000
test('buying with goal money is spending and leaves saved alone', …) // goal_in 30000; pair: expense 20000, goal_out 20000 → spent 20000, saved 30000
test('income and balance checks count as neither')
test('the month spent equals periodTotals for that month')
test.each([['2027-01', 31, 4], ['2027-02', 28, 0], ['2028-02', 29, 1], ['2027-08', 31, 6]])  // days, blanks
test.each([[25000, 'PHP', '250'], [40, 'PHP', '<1'], [9999900, 'PHP', '99,999'], [12000000, 'PHP', '120K'], [125000000, 'PHP', '1.3M'], [250, 'JPY', '250']])
// calendar.spec.js
test('opens on this month with today chosen, and shows its records')
test('a day reads "January 5, spent ₱250, saved ₱300"')
test('a day with more refunds than spending says "50 back"')
test('a month with more moved back than added says "Moved back ₱200"')
test('"Add for this day" records on that day, and is not offered for tomorrow')
test('the next arrow stops at this month unless there are later records; Today returns')
test('arrow keys move between days, and Tab leaves the month in one step')
test('editing a record updates the day at once')
test('fits 320 px and 200% text without scrolling sideways')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. The month is an ARIA grid of buttons with one tab stop. Reuse `TransactionRow` for the day's records and `MoneyInput`'s existing rules in the form. At 200% text the figures under a day may wrap, never clip. `shortAmount` rounds to whole amounts below 100,000 and uses `Intl` compact notation from there.
- [ ] **Step 4:** Run both, plus `transactions` on android and `calendar` on iphone → PASS.
- [ ] **Step 5:** Commit: `feat: add a calendar of spending and saving`

### Task 5: Forest page

**Files:** Create `src/pages/Forest.jsx`, `tests/e2e/forest-page.spec.js`. Modify `src/App.jsx` (route `/forest`), `src/forest/ForestScene.jsx` (level plate becomes a link).

**Consumes:** `SceneFrame`, `TreeLink`, full `forest.trees`, `forest.lanterns`, `forest.grove`, `EARNING`, `DAILY_LIMIT`, `LEVEL_ADDS`.

- [ ] **Step 1: Failing tests**

```js
test('the level plate on Home opens Forest')
test('shows level, points to the next level and what it adds')      // from level 9 on, no "adds" line
test('counts trees, fruits and lit lanterns')                       // 2 growing (1 and 3 fruits) + 1 finished with 4 → 3 trees, 8 fruits; 1 of 2 bills paid → 1
test('draws four trees and lists all six under Growing now, each opening its goal')
test('a goal without a target shows its saved amount')
test('Finished lists every completed goal, and is hidden when there are none')
test('bills this month are read as paid or not paid yet')
test('the points table has every row and the limit of 50')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement in the spec's order, to "screens.png". The scene draws at most four trees and six lanterns, with Diggy happy, about 200 px wide at 360 px. Move the lantern tests from `forest.spec.js` here.
- [ ] **Step 4:** Add `/forest` to the axe and 200% text lists. Run `forest forest-page accessibility` on both projects → PASS.
- [ ] **Step 5:** Commit: `feat: add the Forest page`

### Task 6: Menu and page tops

**Files:** Create `src/ui/Tabs.jsx`. Modify `src/ui/Shell.jsx`, `Page.jsx`, `EmptyState.jsx`, `src/pages/Calendar.jsx`, `Transactions.jsx`, `Goals.jsx`, `Plan.jsx`, `Settings.jsx`. Test `tests/e2e/shell.spec.js`, `diggy.spec.js` and any test that taps "List" or "Goals" in the menu.

**Produces:** `Tabs({ label, items: [{ to, label, current }] })`, links with `aria-current="page"`. `Page({ title, tabs, action, children })` draws the forest band with Diggy peeking over its edge.

- [ ] **Step 1:** Write or change the tests, and watch them fail

```js
test('the menu has Home, Money, Add, Forest and Plan; on a computer also Settings')
test('Money opens Calendar, and its tab reaches List; Plan opens Goals, then Budget and Bills')
test('the menu shows Money on /calendar and /transactions, and Plan on /goals and /plan')
test('old addresses keep their filters')                            // /transactions?category=food&type=expense
test('every page has exactly one Diggy to tap, also when it is empty')
test('the gear covers no tab or title at 320 px and at 200% text')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. The Add button is gold with dark ink. `EmptyState` loses its own scene and Diggy, because the band has them; `Page` takes `mood="thinking"` when its page is empty. The Forest tab has no switch yet. Every page keeps one `h1`; where tabs already name the page it is for screen readers only.
- [ ] **Step 4:** Look at every page at 360 px, 1,280 px and 200% text, light and dark. Expected: matches the drawings, nothing hidden.
- [ ] **Step 5:** Run the full android suite → PASS.
- [ ] **Step 6:** Commit: `feat: group pages under Money, Forest and Plan`

### Task 7: First screen and setup

**Files:** Modify `src/pages/Onboarding.jsx`. Test `tests/e2e/onboarding.spec.js`, `offline.spec.js`, `settings.spec.js`, `accessibility.spec.js` where they start setup.

- [ ] **Step 1: Failing tests**

```js
test('the first screen says "Hoot! I\'m Diggy." and offers Let\'s start and I have a backup file')
test('on an iPhone in Safari, both buttons show the install advice first, then go where they were pointed')
test('Back from the first step returns to the first screen, and typed text is kept')
test('all four steps keep one size, on a phone and on a computer')   // existing, still passes
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. The first screen has Diggy about 280 px wide, feet above the panel, and the drawing's words. The first step's title becomes "About you" and keeps "Everything you enter stays on this device." Diggy is 128 px wide in the steps. The backup button leaves the first step.
- [ ] **Step 4:** Run `onboarding settings offline accessibility` on both projects → PASS.
- [ ] **Step 5:** Commit: `feat: greet new people with a full-size Diggy`

### Task 8: Quests and points in messages

**Files:** Create `src/forest/QuestCard.jsx`, `src/forest/changes.js`, `tests/forest/changes.test.js`, `tests/e2e/quests.spec.js`. Modify `src/pages/Home.jsx`, `src/ui/Toast.jsx`.

**Produces:**
- `changesBetween(before, after) → { points, fruit }`: `points` gained today or 0; `fruit` is `{ name, count }` or `null`. Both are empty when `today` differs or a side is missing. A goal not in `before` never reports fruit.
- `QuestCard({ quests, points, onStart })`, placed after the payday question

- [ ] **Step 1: Failing tests**

```js
// changes.test.js
test('points gained; a loss or a new day is not a gain')
test('a new fruit is named with its count; reaching full is left to the celebration')
// quests.spec.js
test('recording an expense says "Saved. +10" and ticks the first quest')
test('a second expense says only "Saved"')
test('undo takes the points back and reopens the quest')
test('"I spent nothing today" earns 10 and can be undone')
test('each quest opens the form that completes it')     // payday moves focus to the question; backup opens Settings
test('answering payday shows +10 although it has no message of its own')
test('finishing the last quest shows "All done for today" and Diggy celebrates')
test('new quests appear after midnight, and yesterday stays counted')
test('watering the tree to 50% says "Your Laptop tree has 2 fruits."')
test('a quest whose goal was deleted still reads correctly and can be finished')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. `ToastHost` compares each new `forest` with the last through `changesBetween`. A gain joins the message on screen if it appeared within a second; otherwise it shows "+10 points". The "+10" rising from Diggy uses the same change. Quests open the existing forms: `TransactionForm`, `PayBillSheet`, `BalanceForm`, `GoalForm`, `GoalMoveForm`, `BudgetForm`.
- [ ] **Step 4:** Run `quests home transactions plan accessibility` on android, `quests` on iphone → PASS.
- [ ] **Step 5:** Commit: `feat: add daily quests and show points earned`

### Task 9: Celebrations and the first look

**Files:** Create `src/forest/Celebration.jsx`. Modify `src/ui/Sheet.jsx`, `src/App.jsx`. Test `tests/e2e/quests.spec.js`, `accessibility.spec.js`.

**Produces:** `useSheetOpen() → boolean` from `Sheet.jsx`. `Celebration` reads `useOwl()` and renders nothing when there is nothing to celebrate.

- [ ] **Step 1: Failing tests**

```js
test('a level up appears after the form closes, once')              // stored total 45, record an expense → level 2; reload → not shown
test('undo after a level up lowers the points, and that level is not celebrated again')
test('a goal reaching 100% and a level up share one screen')
test('it closes by keyboard, and focus returns to the page')
test('the first open after updating shows the grown forest once, and no level screens')   // forestIntroSeen false, 320 points → level 4
test('someone new sees no screen over the forest after setup')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement as a native `dialog`, shown only when no sheet is open, with a `SceneFrame` and a large Diggy playing `party`. Closing saves `forestIntroSeen: true`, `celebratedLevel` (never lowered) and `celebratedGoals` through `saveSettings`. The first look counts goals already full as celebrated.
- [ ] **Step 4:** Add both screens to the axe list. Run `quests accessibility onboarding` on both projects → PASS.
- [ ] **Step 5:** Commit: `feat: celebrate levels and finished goals`

### Task 10: Whole-app checks

- [ ] **Step 1:** Run axe for every screen in Light at 9:00 and 15:00 and in Dark. Expected: no errors.
- [ ] **Step 2:** `npx vitest run`, then `npm run e2e` in full. Expected: no failures in either project. Rerun an iPhone page crash alone before calling it a failure.
- [ ] **Step 3:** `npm run build`. Expected: JS + CSS under 205 KB compressed.
- [ ] **Step 4:** With 5,000 records, 14 fireflies and the processor slowed four times in Chromium: Home and Calendar open in under 2 seconds after load, and no frame takes over 50 ms while idle.
- [ ] **Step 5:** Go through the app once as a current user and once as someone new, in every appearance, at 320, 360, 390, 768, 1,024 and 1,440 px. Fix what looks wrong, test first.
- [ ] **Step 6:** Update the README's features and folders. Commit: `docs: describe the new forest look`
- [ ] **Step 7:** One fresh reviewer checks everything since `production` against both specs and this plan. Fix what matters, test first.
- [ ] **Step 8: STOP.** Ask the owner before opening a temporary secure address for the phone trial. After the trial, they decide on releasing 1.1.0.
