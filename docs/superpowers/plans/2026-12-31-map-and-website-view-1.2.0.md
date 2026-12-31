# Adventure map and website view, 1.2.0: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Diggy walks a map toward each goal's tree, and Owllet fills a computer screen as if it was made for one.

**Architecture:** A pure function turns a goal's records into a place between 0 and 1 and four stops. The map page draws one SVG path and asks the browser for the point at that share of its length, so stops and Diggy always agree. The website view is CSS grids that begin at 1,024 px over the existing page order. One small hook covers the two things CSS cannot decide: which path to draw, and whether Home shows a calendar.

**Tech Stack:** React 19, Vite, JavaScript, Tailwind 4, React Router, Motion, SVG and CSS. Tests: Vitest, Playwright, axe. No new dependency.

**Spec:** `docs/superpowers/specs/2026-12-31-forest-look-design.md`, sections "Release 1.2.0" and "For all three". Its rules and exact wording apply even where this plan does not repeat them. Drawings: `screens.png` (third phone) and `web.png` (bottom) in the folder beside it.

## Global Constraints

- No amount, date or balance changes. No new table, setting or backup format. Map and calendar are worked out from existing records.
- Below 1,024 px every page except Forest and Map looks and behaves as in 1.1.0. Forest gains its tabs there, and the outer trees no longer get cut off.
- From 1,024 px the side menu stays and content is at most 1,280 px wide.
- Reading order and keyboard order follow what is seen: one order in the page's code, never CSS `order`.
- Only `transform` and `opacity` are animated. With reduced motion or Diggy "Still", he appears at the new place at once. Nothing moves off screen.
- Text sits on a solid plate or card, never on a drawing. Every page has exactly one large Diggy.
- WCAG AA in every appearance, touch areas at least 44 px, usable at 200% text and at 320 px wide.
- JS + CSS stay under 205 KB compressed (178.7 KB today).
- Work on `development`, one Conventional Commit per task, no Claude attribution. No push, merge, release or online address without the owner's yes.
- Do not build while Playwright runs. iPhone tests use one worker.

## Review Focus

1. **The shown goal is deleted or completed while its map is open:** the map moves to the next goal, or to "Plant your first tree". (Task 2)
2. **More saved than the target, or a target raised after stops were reached:** Diggy stops at the tree, and stops follow the new target as the tree already does. (Task 1)
3. **Money moved back, then added again:** Diggy walks back and forward, gold stops stay gold, and the next amount is counted from where he stands. (Tasks 1 and 3)
4. **Window resized, tablet turned, or browser zoomed across 1,024 px with a form open:** the form keeps its text. (Tasks 4 and 6)
5. **Arrow keys on Home's calendar:** they move between days without opening the Money page. Only a click, Enter or Space opens a day. (Task 6)

## Decisions made here

The spec leaves these to the builder. Each needs only a small change if the owner prefers otherwise.

- With one goal there are no chips, because there is nothing to choose.
- Without a target, his bubble counts days: "2 more days of saving to the next stop." One day: "1 more day of saving to the next stop."
- At the tree: "We reached your tree!" The bar's button then becomes "Open goal", since adding more is not offered on Goals either.
- The gold trail fills at once, and Diggy walks over it.
- Two trees stand beside Diggy on Home from 1,024 px. The third appears from 1,280 px, where it fits.
- The level additions (pond, cabin and so on) are not drawn on the map.

## Files

```
src/forest/  map.js (new: place and stops)   MapScene.jsx (new: drawing and Diggy)   trees.js (export highest, savingDays)
src/pages/   Map.jsx (new)   Home  Calendar  Forest  Goals  Plan (changed)
src/ui/      MonthGrid.jsx (new, moved out of Calendar.jsx)   useWide.js (new)   Tabs.jsx  Page.jsx  Shell.jsx (changed)
src/App.jsx  src/index.css  src/forest/ForestScene.jsx  src/ui/SafeToSpend.jsx (changed)
tests/       forest/map.test.js   e2e/map.spec.js   e2e/website.spec.js (new)
```

---

### Task 1: Where Diggy stands

**Files:** Create `src/forest/map.js`, `tests/forest/map.test.js`. Modify `src/forest/trees.js`.

**Interfaces:**
- `trees.js` exports `highest(moves)` and new `savingDays(moves)`: the number of different days of `goal_in`, by the day they were made. `treeFor` uses it.
- Produces `mapFor(goal, transactions) → { place, stops, reached, toNext }`
  - `place`: 0 to 1 along the path. `stops`: four `{ at, label, reached }`, `at` 0.25, 0.5, 0.75, 1.
  - `reached`: how many of the four are reached. `toNext`: `{ amount }`, `{ days }`, or `null` at the tree.

- [ ] **Step 1: Write the failing tests** with `goal`, `made`, `tx` from `tests/forest/data.js`, and `put`/`take` as in `trees.test.js`. The goal's target is 10,000.

```js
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
```

`onDays(count)` builds one `put(100, made(day))` for each day from 2027-01-01.

- [ ] **Step 2:** `npx vitest run tests/forest/map.test.js`. Expected: FAIL, `map.js` does not exist.
- [ ] **Step 3: Implement.** Without a target, days between two stops are spread evenly between their places. `reached` uses `highest` with a target.
- [ ] **Step 4:** `npx vitest run`. Expected: all pass, `trees.test.js` unchanged.
- [ ] **Step 5: Commit** `feat: work out where Diggy stands on the map`

### Task 2: The map page

**Files:** Create `src/pages/Map.jsx`, `src/forest/MapScene.jsx`, `src/ui/useWide.js`, `tests/e2e/map.spec.js`. Modify `src/App.jsx`, `src/ui/Tabs.jsx`, `src/ui/Shell.jsx`, `src/pages/Forest.jsx`, and tests that look for the heading "Your forest".

**Interfaces:**
- Consumes `mapFor`, `treesOf` order through `useOwl().forest.trees`, `TreeLink`'s `sign`, `GoalMoveForm`, `GoalForm`, `PetDiggy`, `Fireflies`.
- `Tabs.jsx` exports `FOREST = [{ to: '/forest', label: 'Forest' }, { to: '/forest/map', label: 'Map' }]`. Shell's Forest link uses it as `pages`.
- `useWide() → boolean`: `useSyncExternalStore` on `matchMedia('(min-width: 64rem)')`.
- `<MapScene goal map say />`: the drawing, stops, tree, Diggy and his bubble.

The two paths, checked in a sketch. Stops and Diggy come from `getPointAtLength(share × getTotalLength())` on this path, turned into percentages of the drawing.

| | Drawing | Path | Tree at x | Diggy's width |
|---|---|---|---|---|
| Below 1,024 px | 360 × 440 | `M50 398 C180 408 322 394 312 332 S52 304 58 236 S318 220 304 158 S238 114 176 120` | 98 | 27% |
| From 1,024 px | 1000 × 420 | `M70 350 C230 380 300 300 330 220 S470 90 560 190 S690 370 770 300 S800 170 850 170` | 945 | 14% |

- [ ] **Step 1: Write the failing browser tests**
  - The Forest tab shows "Forest" and "Map". Map opens `/forest/map`, both keep Forest marked in the menu, and `/forest` still opens. The level 1 headings are "Forest" and "Map", for screen readers.
  - Example goal with ₱5,000 of ₱10,000: the page has the text "Laptop, 50 percent, 2 of 4 stops reached", the bubble says "₱2,500 to the next stop.", the bar says "₱5,000 of ₱10,000".
  - Without a target after 5 days: "Trip, 5 days of saving, 1 of 4 stops reached" and "2 more days of saving to the next stop."
  - Paused: "Paused". At the target: "We reached your tree!", and "Open goal" opens that goal.
  - Three goals: three radio chips by priority then age, the first chosen. Choosing another changes the text and the bar. One goal: no chips.
  - The chosen goal is deleted in the database: the map shows the next goal. No goals: "Plant your first tree" opens the goal form, with Diggy at Start.
  - At 320 px, 360 × 640 and 390 × 844, at 0, 50 and 100%: Diggy and his bubble are inside the screen's width, do not overlap each other, and nothing scrolls sideways. At 360 × 640 the drawing and the bar fit above the menu without scrolling, with one goal.
  - At 200% text, the bubble, chips and bar are readable and inside the screen's width.
- [ ] **Step 2:** `npx vite build && npx playwright test map --project=android`. Expected: FAIL, the address opens Home.
- [ ] **Step 3: Implement.**
  - The drawing is `aria-hidden`; the text version is a paragraph for screen readers. Stops not reached are cream with a number, reached ones gold. Their labels are plates beside them.
  - Colors come from the existing `--scene-*` variables, so the map follows the time of day. Fireflies appear in the evening as elsewhere.
  - The drawing keeps its shape and is as large as fits: the smaller of the full width and the height left between tabs and bar, never under 18rem wide. The ground color fills the rest.
  - The bubble stands on the side of Diggy with more room, at the height of his head.
  - The Forest page swaps its "Your forest" plate for the same tabs. The scene's own name stays "Your forest".
- [ ] **Step 4:** `npx playwright test map forest-page shell offline --project=android`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add the adventure map`

### Task 3: Diggy walks

**Files:** Modify `src/forest/MapScene.jsx`, `tests/e2e/map.spec.js`.

- [ ] **Step 1: Write the failing tests**
  - Add ₱2,500 through the bar at 25%: right after saving, Diggy is between the two places; within 3 seconds he stands at 50%, and the text says "2 of 4 stops reached".
  - Partway, he is on the path: his feet are within 3% of the drawing's width from a point of it.
  - With reduced motion, and with Diggy "Still", he is at 50% in the first frame after the form closes.
  - Choosing another goal, opening the page, and crossing 1,024 px place him at once.
  - Moving money back on Goals and returning to the map shows him further back with stop 1 still gold.
- [ ] **Step 2:** Run them. Expected: the first two FAIL because he jumps.
- [ ] **Step 3: Implement** with `animate(from, to, { duration: 1.2, ease: 'easeInOut', onUpdate })` from `motion/react`. A wrapper the size of the drawing holds Diggy and gets `translate(x%, y%)`. He walks only when the same goal's `place` changes on the same path. `MotionConfig` does not cover this call, so check `useReducedMotion()` and `diggyMoves` here. Stop the animation on unmount.
- [ ] **Step 4:** `npx playwright test map diggy --project=android`, then `--project=iphone`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: let Diggy walk to his new place on the map`

### Task 4: Room on a computer

**Files:** Modify `src/ui/Shell.jsx`, `src/ui/Page.jsx`, `src/index.css`, `src/pages/Goals.jsx`, `src/pages/Plan.jsx`. Create `tests/e2e/website.spec.js`.

**Interfaces:**
- `Page` gains `wide`. Without it the page is one column of at most `max-w-2xl`, centered, as today.
- `@utility cards`: a grid with `gap: 1rem` and items at the top; one column, two from 64rem.

- [ ] **Step 1: Write the failing tests**
  - At 1,440 px, Goals with four goals: cards 1 and 2 share a top edge, 3 and 4 the next, and "New goal" spans both columns. The same for four budgets and four bills.
  - At 1,023 px they are one column. At 1,920 px content is at most 1,280 px wide.
  - List and Settings are at most 672 px wide at 1,440 px.
  - Tab moves through the goal cards in the order seen.
  - A goal form with typed text keeps it when the window goes from 1,440 to 800 px and back.
  - No sideways scrolling at 1,024, 1,280, 1,440 px, or at 1,024 px with 200% text.
- [ ] **Step 2:** Build and run `website`. Expected: FAIL.
- [ ] **Step 3: Implement.** `main` keeps `max-w-2xl` and takes `lg:max-w-[84rem]`, which is 1,280 px plus its side padding.
- [ ] **Step 4:** `npx playwright test website goals plan settings transactions --project=android`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: use two columns for plans on a computer`

### Task 5: Calendar on a computer

**Files:** Create `src/ui/MonthGrid.jsx`. Modify `src/pages/Calendar.jsx`, `tests/e2e/calendar.spec.js`, `tests/e2e/website.spec.js`.

**Interfaces:** Produces `<MonthGrid month at onMove onOpen />`
- `at`: the day that takes keyboard focus. Arrow keys call `onMove(day)` and focus it, within the month.
- Without `onOpen`, a click calls `onMove`, and the day at `at` is shown and announced as chosen. With `onOpen`, a click, Enter or Space calls `onOpen(day)`, and no day is chosen.
- `/calendar?day=2027-01-02` opens with that day chosen.

- [ ] **Step 1: Write the failing tests**
  - `?day=2027-01-02` opens January with day 2 chosen and its records below. `?day=2027-02-31` and `?day=hello` open today.
  - At 1,440 px the chosen day stands to the right of the month, their tops level with each other, and Tab goes from the month to the day.
  - At 1,023 px the day is below the month.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Move `Day`, the week rows and the arrow keys out of `Calendar.jsx` unchanged, then add `onOpen`. Check the address with `isDate`.
- [ ] **Step 4:** `npx playwright test calendar website --project=android`. Expected: PASS, with every existing calendar test unchanged.
- [ ] **Step 5: Commit** `feat: show the month beside the chosen day on a computer`

### Task 6: Home on a computer

**Files:** Modify `src/pages/Home.jsx`, `src/forest/ForestScene.jsx`, `src/ui/SafeToSpend.jsx`, `tests/e2e/website.spec.js`, `tests/e2e/forest.spec.js`.

Three rows of two columns, 3 to 2, with a gap of 1rem. In code order, which is also the phone's order:

| Left | Right |
|---|---|
| Forest | Safe to spend, and "Correct my balance" when it shows |
| This month's calendar | Payday question or its follow-up, then quests |
| Overview, then backup reminder | Recent records |

- [ ] **Step 1: Write the failing tests**
  - At 1,024 and 1,440 px each row's two parts share a top edge. Safe to spend no longer overlaps the forest, and its card is as tall as the forest until its details are opened.
  - The calendar shows the current month and the same amounts as the Money page. Clicking day 4 opens `/calendar?day=2027-01-04` with it chosen. Arrow keys move focus and stay on Home; Enter opens the day.
  - Below 1,024 px, Home has no calendar at all, and the phone order is as in 1.1.0.
  - Five goals: two trees and "and 3 more" at 360 and 1,024 px, three trees and "and 2 more" at 1,280 px. Three goals at 1,280 px: no "more" sign.
  - `forest.spec.js`'s overlap tests also run at 1,024 and 1,440 px.
  - ₱99,999,999 safe to spend fits its card at 1,024 px. With an empty new account, and with no recent records, no column looks broken.
  - The payday form keeps its typed amount when the window crosses 1,024 px.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** Render the calendar only when `useWide()` is true, so phones do not work it out. Nothing else on Home may depend on the hook, or forms would lose their text. The third tree is 22% wide at `-left-[22%]`, shown with `max-xl:hidden`. The calendar card has the heading, "spent" and "saved" keys as drawn, and `MonthGrid`. If the kept day is not in the current month, focus starts on today.
- [ ] **Step 4:** `npx playwright test website home forest quests --project=android`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: lay out Home for a computer`

### Task 7: Forest and map on a computer

**Files:** Modify `src/pages/Forest.jsx`, `src/pages/Map.jsx`, `tests/e2e/forest-page.spec.js`, `tests/e2e/map.spec.js`, `tests/e2e/website.spec.js`.

- [ ] **Step 1: Write the failing tests**
  - Forest at 1,440 px: the scene on the left, level, counts and lists on the right, 3 to 2. The scene stays in view while the lists scroll.
  - Trees beside Diggy: 2 at 360, 768 and 1,024 px, 4 at 900 and 1,280 px. All are inside the scene. (In 1.1.0 the outer two are partly cut off from 768 to about 880 px.)
  - Map at 1,024 and 1,440 px uses the wide path, fills the content's width where the height allows, and at 1,440 × 900 needs no scrolling.
  - At 0, 50 and 100% on the wide path, Diggy and his bubble are inside the drawing.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3: Implement.** The scene is `lg:sticky` at the top of its column. The level card overlaps it only below 1,024 px. The outer trees are 22% wide at `-left-[22%]` and `-right-[22%]`, and depend on the scene's own width, not the screen's: `@container` on the scene and `@min-[35.5rem]:flex` on them.
- [ ] **Step 4:** `npx playwright test forest-page map website --project=android`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: lay out the forest and map for a computer`

### Task 8: The whole app

- [ ] **Step 1:** Add the map to `offline.spec.js`, and to `accessibility.spec.js` with every appearance it covers. Run accessibility at 1,280 px for Home, Calendar, Goals, Forest and Map too.
- [ ] **Step 2:** Take pictures of every page at 320, 360, 390, 768, 1,024, 1,280 and 1,440 px, in morning, afternoon and evening, and of the map at 0, 10, 50, 95 and 100% on both paths. Look at each against the drawings. Fix what looks wrong, with a test where one can catch it.
- [ ] **Step 3:** With 5,000 records and the processor slowed four times: Map and wide Home open within 2 seconds, and no frame takes over 50 ms while Diggy walks.
- [ ] **Step 4:** Update `README.md`: the map in Features, and remove "pages use one centered column" from Constraints. Replace its Forest picture, and add one of the website view.
- [ ] **Step 5:** `npx vitest run`, then the full suites for `android` and `iphone`. Expected: all pass. JS + CSS under 205 KB compressed.
- [ ] **Step 6: Commit** `docs: describe the map and website view`
- [ ] **Step 7:** A fresh reviewer on the most capable model checks everything since `production`, with the spec, this plan and Review Focus. One pass of fixes, each with a test that failed first, then the full suites again.
- [ ] **Step 8:** Stop. Ask before opening a temporary address for the owner's phone and computer trial, and before any release.
