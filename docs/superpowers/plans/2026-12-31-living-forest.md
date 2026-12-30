# Living Forest (part 1) Implementation Plan

> Tasks 1 to 6 are built. Tasks 7 to 10 are replaced by `2026-12-31-forest-look-1.1.0.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Home becomes a forest that visibly grows from the person's real records, with points, levels and daily quests.

**Architecture:** Pure functions in `src/forest/` work out points, levels, trees, lanterns, quests and speech from the records already loaded by `useOwlQuery`. Only what records cannot show is stored: a new `days` table and a few fields in `settings`. `Pages` computes one `forest` object and shares it through the existing `OwlData` context; components only draw it.

**Tech Stack:** React 19, Vite, JavaScript, Tailwind 4, React Router, Dexie 4, SVG and CSS. Tests: Vitest, fake-indexeddb, Playwright, axe. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-30-living-forest-design.md`, part 1. Read it with this plan; its tables and exact wording are not repeated here.

## Global Constraints

- Never reward spending more, and never reward by amount. At most 50 points a day.
- No amount, date or balance of an existing record changes. Money figures keep coming from `src/money/`.
- Existing users' data must open unchanged. The database name stays `owl` and the backup marker stays `owl`.
- Backups with format version 1 must still restore.
- Nothing shames: no red or warning look for unlit lanterns, unfinished quests or missed days.
- Only `transform` and `opacity` are animated. Nothing moves with reduced motion or `settings.diggyMoves === false`, or while the scene is off screen.
- The compressed download (JS + CSS) grows by at most 25 KB. Record the size from `vite build` before Task 1.
- WCAG AA contrast in both themes, 44 px touch areas, text on a solid plate, usable at 200% text.
- Safe to spend is visible without scrolling at 360 × 640.
- Work on `development`. Commit messages follow Conventional Commits, with no Claude attribution. Pushing, merging and releasing wait for the owner.
- iPhone tests run with one worker (already configured). Build before running Playwright.

## Review Focus

1. **Updating with years of data:** a version 1 database opens with every record intact and past days worked out once. (Task 5)
2. **App left open past midnight:** yesterday's points are fixed before anything can be deleted, and new quests appear. (Tasks 5 and 7)
3. **Undo after a level up:** points fall back, and the same level is not celebrated twice. (Task 9)
4. **A goal deleted, renamed or completed while its quest is showing:** the quest still reads correctly and can still be finished. (Tasks 4 and 7)
5. **Long names, many goals and very large amounts:** signs shorten the name, nothing overlaps Diggy, and links keep the full text. (Tasks 1 and 6)

## Record shapes

```js
// New table. One row per day, id is the local date.
// days: { id, points, quests, nothingSpent }
//   points: null while the day is running, then 0 to 50
//   quests: null, or [{ kind, id?, dueDate? }] in display order
// goals gain:    completedAt (time or undefined), set the first time status becomes 'completed'
// settings gain: setupDoneAt (time or null), forestIntroSeen (false), celebratedLevel (1), celebratedGoals ([])

// forest, added to the OwlData value by Pages
// { today, points: { today, total }, level, trees, moreTrees, grove, lanterns, quests }
```

## Files

```
src/forest/  points.js levels.js trees.js lanterns.js quests.js speech.js changes.js buildForest.js
             Tree.jsx ForestScene.jsx QuestCard.jsx YourForest.jsx Celebration.jsx
src/data/    days.js (new); db.js settings.js goals.js onboarding.js backup.js (changed)
src/ui/      owlData.js Toast.jsx Sheet.jsx JungleScene.jsx (changed)
src/pages/   Home.jsx Goals.jsx (changed)      src/App.jsx (changed)
tests/forest/*.test.js   tests/data/days.test.js   tests/e2e/forest.spec.js
```

---

### Task 1: Drawings for the owner to approve

**Files:** Create `src/forest/Tree.jsx`, `src/forest/ForestScene.jsx`. Modify `src/ui/JungleScene.jsx`, `src/index.css`.

**Produces:**
- `Tree({ stage, golden, flowers, size })`: SVG only, `aria-hidden`. `stage` 0 to 5; fruit count by stage is `[0, 0, 1, 2, 3, 4]`; `golden` for a full tree with a target; `flowers` instead of fruit for goals without a target.
- `ForestScene({ level, trees, moreTrees, grove, lanterns, children })`: background, level additions 2 to 9, grove, lanterns and tree positions. `children` holds Diggy, plates and bubble. In this task it takes sample props and has no links.

- [ ] **Step 1:** Record the current build size. Give `JungleScene` colors CSS variables with today's colors as fallbacks, so onboarding and empty states do not change. Define dusk values for `[data-theme=dark] .forest` in `src/index.css`.
- [ ] **Step 2:** Draw the six tree stages, the lantern (lit, unlit), the eight level additions and the grove, in the style of the existing leaves and Diggy.
- [ ] **Step 3:** Make one contact sheet at phone size with a temporary script outside the repo: six stages with and without a target; the scene with 0, 1, 3 and 5 goals; levels 1, 5 and 9; light and dusk; 390 × 844 and 360 × 640; one 40-letter goal name.
- [ ] **Step 4:** Look at the sheet. Diggy's face, signs and lanterns must not overlap in any version. Fix and redraw until true.
- [ ] **Step 5: STOP.** Send the sheet to the owner and wait for approval. Redraw on feedback.
- [ ] **Step 6:** Commit: `feat: draw the forest`

### Task 2: Points and levels

**Files:** Create `src/forest/points.js`, `src/forest/levels.js`. Test `tests/forest/points.test.js`, `tests/forest/levels.test.js`.

**Produces:**
- `DAILY_LIMIT = 50`; `EARNING = [{ id, label, points }]`, the spec's table in order, ids `record goal bill payday balance plan backup`
- `setupEnd(settings) → number`: `setupDoneAt ?? (createdAt ?? 0) + 60_000`
- `pointsByDay({ transactions, goals, bills, budgets, paydays, settings, days }) → Map<date, number>`, capped, ignoring stored `points`
- `totalPoints(data, today) → { today, total }`: stored `points` for days before `today`, live for `today`, later days ignored
- `pointsForLevel(n)`, `levelFor(total) → { number, name, into, needed }`, `LEVEL_ADDS = { 2: 'flowers', ... 9: 'a treehouse' }`

- [ ] **Step 1: Failing tests.** `at(day, hour)` builds a local time; rows come from `tests/tx.js` with that `createdAt`.

```js
test.each([
  ['an expense', { transactions: [tx('expense', 100, now)] }, 10],
  ['ten expenses', { transactions: Array.from({ length: 10 }, () => tx('expense', 100, now)) }, 10],
  ['a small amount and a large one earn the same', { transactions: [tx('goal_in', 999_999_999, now)] }, 20],
  ['nothing spent', { days: [{ id: DAY, points: null, quests: null, nothingSpent: true }] }, 10],
  ['a bill earns only the bill row', { transactions: [tx('expense', 100, { ...now, billId: 'b', billDueDate: DAY })] }, 15],
  ['a payday earns only the payday row', { transactions: [tx('income', 100, { ...now, paydayDate: DAY })], paydays: [{ id: DAY, status: 'received', ...now }] }, 10],
  ['a missed payday', { paydays: [{ id: DAY, status: 'missed', ...now }] }, 10],
  ['a schedule change', { paydays: [{ id: DAY, status: 'schedule_changed', ...now }] }, 0],
  ['money put in and taken out again', { transactions: [tx('goal_in', 500, now), tx('goal_out', 500, now)] }, 0],
  ['money put in, then a purchase from a goal', { transactions: [tx('goal_in', 500, now), tx('goal_out', 500, { ...now, pairId: 'p' }), tx('expense', 500, { ...now, pairId: 'p' })] }, 30],
])('%s', (_, data, points) => expect(pointsByDay({ ...EMPTY, ...data }).get(DAY) ?? 0).toBe(points))

test('everything in one day stops at 50')
test('a backdated record counts on the day it was made')          // date a week ago, createdAt DAY → DAY only
test('setup earns nothing')                                       // createdAt === setupDoneAt → 0; one ms later → counts
test('without setupDoneAt, the first minute counts as setup')
test('a finished day keeps its stored points')                    // stored 40, records gone → total 40
test('days after today are ignored')
test.each([[0, 1], [49, 1], [50, 2], [149, 2], [150, 3], [299, 3], [300, 4], [500, 5], [2250, 10]])('%i points is level %i')
test.each([[1, 'New Sprout'], [2, 'New Sprout'], [3, 'Forest Friend'], [6, 'Path Finder'], [10, 'Tree Keeper'], [15, 'Canopy Guide'], [40, 'Forest Guardian']])
```

- [ ] **Step 2:** `npx vitest run tests/forest` → FAIL, modules missing.
- [ ] **Step 3:** Implement. Use `localDate(new Date(createdAt))` for a record's day. `backup` uses `settings.lastExportAt`. `plan` uses `createdAt` of goals, bills and budgets.
- [ ] **Step 4:** Run again → PASS.
- [ ] **Step 5:** Commit: `feat: work out points and levels from records`

### Task 3: Trees and lanterns

**Files:** Create `src/forest/trees.js`, `src/forest/lanterns.js`. Test `tests/forest/trees.test.js`, `tests/forest/lanterns.test.js`. Modify `src/data/goals.js` (`completedAt`), `tests/data/goals.test.js`.

**Produces:**
- `treeFor(goal, transactions) → { id, name, stage, fruit, golden, flowers, balance, target, percent }`; `percent` is the true current one, `null` without a target
- `treesOf(goals, transactions) → { trees, moreTrees, grove }`; `trees` up to 3 active or paused, by priority then `createdAt`; `grove` is every completed goal, plus archived ones with `completedAt` or that reached their target
- `lanternsOf(bills, transactions, today) → [{ billId, name, dueDate, paid }]`, at most 6

- [ ] **Step 1: Failing tests**

```js
test.each([[0, 0], [999, 0], [1000, 1], [2500, 2], [5000, 3], [7499, 3], [7500, 4], [10000, 5]])('%i of 10,000 is stage %i')
test('taking money out leaves the tree but not the figure')       // in 5000, out 4000 → stage 3, percent 10
test('deleting the record that grew it makes it smaller')
test('raising the target recalculates the size')
test.each([[0, 0], [1, 0], [3, 1], [7, 2], [14, 3], [30, 5]])('no target: added on %i days is stage %i')
```

The spec names five sizes for goals without a target: sprout, small, young, bigger, full. They are stages 0, 1, 2, 3 and 5.

```js
test('no target: two deposits on one day count once, by the day they were made')
test('shows three trees by priority then age, and counts the rest')
test('paused goals are shown, archived ones are not')
test('the grove keeps completed goals after archiving, with or without a target')
test('a goal archived before the update stays only if it reached its target')
test('a weekly bill has a lantern for each due date this month')
test('paid ones are lit, skipped ones are gone, last month is not shown')
test('with more than six, unpaid come first by date, then the latest paid')
// goals.test.js
test('completing a goal records when, once')                      // complete, reopen, complete → first completedAt kept
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. The peak is the highest running balance over the goal's records sorted by `date` then `createdAt`. Lanterns combine `paidDueDates` with `unpaidDueDates(bill, paid, monthEnd)`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: grow trees and lanterns from records`

### Task 4: Quests and speech

**Files:** Create `src/forest/quests.js`, `src/forest/speech.js`. Test `tests/forest/quests.test.js`, `tests/forest/speech.test.js`.

**Consumes:** `backupDue` (`src/data/backup.js`), `unansweredPaydays`, `unpaidBills`, `safeToSpend`, `latestCheck`, `budgetUsage`, `setupEnd`.

**Produces:**
- `chooseQuests(data, today) → [{ kind, id?, dueDate? }]`; kinds `record payday bill start plant water backup check budget`
- `questsNow(quests, data, today) → [{ kind, id, dueDate, label, done }]`
- `linesFor(data, { quests, trees, today, money }) → string[]`, one to three

- [ ] **Step 1: Failing tests**

```js
test('spending is always first, then the first two that apply, in the order of the design')
test('fewer are given when fewer apply')
test('no watering quest when safe to spend is zero or less, or there is no balance')
test('watering is offered for a goal without a target, but not for a full one')
test.each(['expense', 'refund'])('%s completes the spending quest, even with an earlier date')
test.each(['income', 'a bill payment', 'a payday answer'])('%s does not complete the spending quest')
test('"nothing spent" completes it')
test('undoing the record makes the quest open again')
test('"Not yet" completes the payday quest')                       // settings.paydaySnoozedOn === today
test.each(['paid', 'skipped', 'stopped'])('a bill quest is done when the bill is %s')
test('adding to any goal completes the watering quest')
test('a renamed goal shows its new name; a deleted or completed one reads "Add to a goal"')
// speech: one test per line of the design, asserting its exact example text, plus:
test('late pay is not mentioned again after "Not yet"')
test('at most three lines, in the order of the design')
test('due today and tomorrow are named, other days use the weekday')
test('no fixed payday: "About ₱500 a day for the next 30 days."')
test('nothing left to spend: "9 days to payday." with no daily figure')
```

- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Quest completion is always worked out from records, never stored. A watering quest is done when that day's `goal` row in Task 2 is earned, so export that check from `points.js` as `earnedOn(data, day) → Set<id>` and use it in both. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: choose daily quests and what Diggy says`

### Task 5: Saving days, setup and backups

**Files:** Create `src/data/days.js`, `src/forest/buildForest.js`. Modify `src/data/db.js`, `settings.js`, `onboarding.js`, `backup.js`, `src/ui/owlData.js`, `src/App.jsx`, `tests/e2e/helpers.js`. Test `tests/data/days.test.js`, `tests/data/backup.test.js`, `tests/e2e/forest.spec.js`.

**Produces:**
- `openDay(today) → Promise<void>`: in one transaction, stores `points` for every earlier day that has none, then chooses quests for `today` if it has none
- `spentNothing(today)`, `undoSpentNothing(today)`
- `buildForest(data, today) → forest` (shape above)
- `useOwl()` also returns `days` and `forest`

- [ ] **Step 1: Failing tests**

```js
// days.test.js
test('past days are worked out once, and later deletes do not lower them')
test('a day with quests but no activity is stored as 0')
test('calling it twice changes nothing')
test('quests chosen in the morning stay the same after the situation changes')
test('saying nothing was spent does not block undo of the last delete')  // lastChangeAt is unchanged
test('setup leaves a new user at 0 points and level 1')
test('erasing everything also clears the days')
// backup.test.js
test('days, setup time and celebrations survive a backup and restore')
test('a version 1 backup restores, and openDay works out its past days')
test.each([['points', 51], ['points', '10'], ['id', 'x'], ['nothingSpent', 1], ['quests', 'all']])('days with a bad %s are refused')
test('version 3 is refused as newer')                              // update the existing newer-version test
// forest.spec.js
test('data saved by the earlier version opens unchanged')
```

The last test serves a blank page with `page.route`, creates the `owl` database at IndexedDB version 10 (Dexie's version 1) with the six old stores and `example()` rows, then opens the app. It expects ₱4,500 safe to spend, the Laptop goal, and seven stores.

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
  - `db.version(2).stores({ days: 'id' })`, keeping version 1 as it is.
  - `FORMAT_VERSION = 2`. `readBackup` gives a version 1 file `days: []` before checking it. New settings and goal fields are optional in the check, but must have the right type.
  - `completeOnboarding` ends by saving `setupDoneAt: Date.now()`, `forestIntroSeen: true`.
  - `days.js` writes with `db.transaction`, not `act`, so `lastChangeAt` does not move.
  - In `Pages`: `const today = useToday()`. When onboarded and no `days` row for `today` has quests, call `openDay(today)`. This one condition covers the first start, midnight and a restored old backup. `forest` comes from `useMemo`.
  - Add `forestIntroSeen: true` to the settings in `tests/e2e/helpers.js`.
- [ ] **Step 4:** `npx vitest run`, build, `npx playwright test forest onboarding settings --project=android` → PASS.
- [ ] **Step 5:** Commit: `feat: save forest days and include them in backups`

### Task 6: The forest on Home

**Files:** Modify `src/forest/ForestScene.jsx`, `src/pages/Home.jsx`, `src/owl/PetDiggy.jsx`, `src/pages/Goals.jsx`, `src/index.css`. Test `tests/e2e/forest.spec.js`, `home.spec.js`, `accessibility.spec.js`.

**Consumes:** `forest`, `linesFor`, `Tree`.

**Produces:** `PetDiggy` accepts `onPet`. Goals opens at `#goal-<id>`; each goal card has that id. The level plate is a button named "Level 3, Forest Friend. Open your forest", with `onOpenForest` supplied in Task 8.

- [ ] **Step 1: Failing tests**

```js
test('each goal is a tree that opens that goal')                  // link 'Laptop tree, 30 percent, ₱3,000 of ₱10,000' → goal in view
test('with no goals, the soil opens the new goal form')           // link or button 'Plant your first tree'
test('five goals show three trees and "and 2 more"')
test('tapping Diggy moves to his next line and announces it')     // and it is not announced on load
test('lanterns say which bills are paid')
test('safe to spend is above the bottom bar on a 360 by 640 screen')
test('a 40-letter goal name does not overlap Diggy or push the page sideways')
test('nothing in the forest moves with reduced motion, or when Diggy is Still')
test('movement stops when the forest is scrolled off screen')
test('each goal card shows its tree, and adding money there grows it without leaving the page')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. The scene replaces the greeting header; the greeting stays the `h1`, on a plate. Trees are `Link`s placed over the drawing, so they are real focusable elements. Lanterns get one visually hidden list. An `IntersectionObserver` sets `data-paused` on the scene, and CSS stops animations. Only one Diggy stays on Home, because `diggy.spec.js` counts them.
- [ ] **Step 4:** Run `forest home diggy accessibility shell` on android → PASS. Compare a real screenshot of Home in both themes with the approved sheet.
- [ ] **Step 5:** Commit: `feat: turn Home into the forest`

### Task 7: Quests card and points in messages

**Files:** Create `src/forest/QuestCard.jsx`, `src/forest/changes.js`. Modify `src/pages/Home.jsx`, `src/ui/Toast.jsx`. Test `tests/forest/changes.test.js`, `tests/e2e/forest.spec.js`.

**Produces:**
- `changesBetween(before, after) → { points, fruit }`: `points` gained today or 0; `fruit` is `{ name, count }` or `null`. Both are empty when `today` differs or either side is missing. A goal not in `before` never reports fruit.
- `QuestCard({ quests, points, onStart })`

- [ ] **Step 1: Failing tests**

```js
// changes.test.js
test('points gained; a loss or a new day is not a gain')
test('a new fruit is named with its count; reaching full is left to the celebration')
// forest.spec.js
test('recording an expense says "+10" and ticks the first quest')
test('a second expense says only "Saved"')
test('undo takes the points back and reopens the quest')
test('"I spent nothing today" earns 10 and can be undone')
test('each quest opens the form that completes it')               // payday moves focus to the payday question; backup goes to Settings
test('answering payday shows +10 although it has no message of its own')
test('finishing the last quest shows "All done for today" and Diggy celebrates')  // data-act 'party'
test('new quests appear after midnight, and yesterday stays counted')
test('watering the tree to 50% says "Your Laptop tree has 2 fruits."')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. `ToastHost` keeps the last `forest` and calls `changesBetween` when it changes. A gain joins the message on screen if one appeared within a second; otherwise it shows its own message, "+10 points". The "+10" that rises from Diggy uses the same change. Quest buttons reuse the existing forms: `TransactionForm`, `PayBillSheet`, `BalanceForm`, `GoalForm`, `GoalMoveForm adding`, `BudgetForm`.
- [ ] **Step 4:** Run `forest home transactions plan` on android → PASS.
- [ ] **Step 5:** Commit: `feat: add daily quests and show points earned`

### Task 8: Your forest

**Files:** Create `src/forest/YourForest.jsx`. Modify `src/pages/Home.jsx`. Test `tests/e2e/forest.spec.js`, `accessibility.spec.js`.

**Produces:** `YourForest({ onClose })`, a `Sheet` titled "Your forest".

- [ ] **Step 1: Failing test** `the level plate opens Your forest`: shows the level and name, points to the next level, what the next level adds (nothing from level 9 on), every grove tree by name, and a table with all rows of `EARNING` and the 50-point limit. Add the sheet to the axe list.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: show level, grove and how points are earned`

### Task 9: Celebrations and the first look

**Files:** Create `src/forest/Celebration.jsx`. Modify `src/ui/Sheet.jsx`, `src/App.jsx`. Test `tests/e2e/forest.spec.js`, `accessibility.spec.js`.

**Produces:** `useSheetOpen() → boolean` from `Sheet.jsx`, counting open sheets. `Celebration` reads `useOwl()` and renders nothing when there is nothing to celebrate.

- [ ] **Step 1: Failing tests**

```js
test('a level up appears after the form closes, once')            // stored days total 45, record an expense → level 2; reload → not shown
test('undo after a level up lowers the points but does not celebrate that level again')
test('a goal reaching 100% and a level up share one screen')
test('it can be closed by keyboard, and focus returns to the page')
test('the first open after the update shows the grown forest once, and no level screens')  // forestIntroSeen false, stored 320 points → level 4
test('a new user sees the forest after setup, with no screen over it')
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement as a native `dialog` shown only when no sheet is open. Closing saves `forestIntroSeen: true`, `celebratedLevel` (never lowered) and `celebratedGoals` with every goal now at its target, through `saveSettings`. Diggy plays `party`. Add both screens to the axe list.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: celebrate levels and finished goals`

### Task 10: Whole-app checks

**Files:** Modify `README.md`, plus tests or code for anything found.

- [ ] **Step 1:** Add to the text-at-200% test: Home with three trees and a long name. Expected: no sideways scrolling and no hidden text.
- [ ] **Step 2:** `npx vitest run`, then `npm run e2e` in full. Expected: no failures in either project. Rerun an iPhone page crash alone before calling it a failure.
- [ ] **Step 3:** Compare the build with the size recorded in Task 1. Expected: at most 25 KB more, compressed.
- [ ] **Step 4:** With 5,000 records and 4× CPU slowdown in Chromium, open Home and scroll. Expected: opens in under 2 seconds after load and no animation frame over 50 ms while idle.
- [ ] **Step 5:** Work through the app once as an existing user and once as a new user, in both themes, and look at screenshots.
- [ ] **Step 6:** Update the README's feature list and folder list. Commit: `docs: describe the forest`
- [ ] **Step 7:** One fresh reviewer checks the whole branch against the spec and this plan. Fix what matters, test first.
- [ ] **Step 8: STOP.** The owner tries it on a real phone, then says whether to release it as 1.1.0.
