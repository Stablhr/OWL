# OWL Release 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an installable, offline budgeting app whose main number, Safe to spend, is correct and whose data survives real daily use.

**Architecture:** Pure functions in `src/money/` calculate every number from plain records. `src/data/` is the only code that writes to IndexedDB, and each action is one Dexie transaction. React pages read with `useLiveQuery` and never calculate money themselves.

**Tech Stack:** React, Vite, JavaScript, Tailwind CSS 4, React Router, Dexie, Motion, Lucide, vite-plugin-pwa. Tests: Vitest, fake-indexeddb, Playwright, axe.

**Spec:** `docs/superpowers/specs/2026-12-30-owl-release-1-design.md`. Read it with this plan.

## Global Constraints

- JavaScript only. No server, analytics, remote fonts or other network calls at runtime.
- Amounts are positive whole minor units (centavos). Only `balance_check` may be 0. No floating-point money.
- Dates are local `YYYY-MM-DD` strings, never in the future for transactions. Never use `toISOString()` to get a date.
- "Saved" appears only after the write succeeds; on failure the form keeps its contents.
- Unbuilt pages are not in the menu. Recharts is not installed.
- Light: page `#F7F0D9`, card white, text `#173B2A`, buttons `#244E35` with white text. Gold, lime, orange and leaf are fills only.
- Dark: page `#0F2119`, card `#173B2A`, text `#F7F0D9`, quieter text `#C5D1B8`, borders `#6F8F7C`, buttons `#B7C94A` with `#173B2A` text, alert text `#F2A0AE`.
- Manrope for the interface, Fredoka for short headings, both bundled. Money uses tabular numerals.
- WCAG AA contrast, visible focus, 44px touch targets, reduced motion respected, status never by color alone.
- Copy states amount, period and next step, and never blames.
- The three reference images are never added to the repository.

## Review Focus

1. **App left open past midnight:** "today", the window and payday prompts update when the app is seen again. (Task 9)
2. **Double tap on Save, Yes or Paid:** exactly one record. (Tasks 7 and 11)
3. **Amounts as people type them** (`1,250.50`, `₱500`, `12.345`, `0`, empty): read correctly or refused with a reason, never silently rounded. (Task 2)
4. **Same record open in two tabs:** saving one that was deleted elsewhere says so and does not recreate it. (Task 6)
5. **A backup that is valid JSON but damaged inside** (missing goal, negative goal balance): refused, current data untouched. (Task 8)

## Known limit

A refund for something bought from a goal lowers that category's budget use, although the purchase never raised it. Mark it in `budgets.js` with `// shortcut:`. Until then, users can delete the purchase instead of adding a refund.

## Record shapes

```js
// transactions
{ id, type, amount, date, category, description, note, paymentMethod,
  checkId, goalId, billId, billDueDate, paydayDate, pairId, createdAt, updatedAt }
// type: 'balance_check' | 'income' | 'expense' | 'refund' | 'goal_in' | 'goal_out'
// balance_check also has: seq (1, 2, 3...), previousCash (null for the first)
// checkId: the balance check this record counts on top of. Unused links are null.

// schedule
{ kind, anchor, days, until }
// kind: 'once' | 'weekly' | 'biweekly' | 'twice_monthly' | 'monthly' | 'yearly' | 'irregular'
// anchor: first date. days: [15, 30] or [31] for the two monthly kinds. until: last date used, or null

// goals:    { id, name, target, targetDate, priority, category, status, createdAt, updatedAt }
//           priority: high|normal|low. status: active|paused|completed|archived
//           category: emergency|gadget|travel|education|home|gift|other
// bills:    { id, name, amount, category, schedules: [schedule], skipped: [date], stoppedOn, createdAt, updatedAt }
// budgets:  { id, limit, createdAt, updatedAt }   id: 'overall' or an expense category
// paydays:  { id, status, createdAt, updatedAt }  id: the date. status: received|missed|schedule_changed
// settings: { id: 'app', nickname, owlName, currency, paySchedules: [schedule], usualPay, theme,
//             budgetPeriod, noticeAt, paydaySnoozedOn, lastExportAt, backupSnoozedUntil,
//             firstUsedOn, onboarded, createdAt, updatedAt }
```

## Files

```
src/money/   amount.js dates.js schedule.js ledger.js budgets.js goals.js safeToSpend.js categories.js
src/data/    db.js errors.js transactions.js paydays.js bills.js goals.js budgets.js settings.js backup.js storage.js
src/owl/     Owl.jsx mood.js
src/ui/      Shell.jsx Button.jsx Field.jsx MoneyInput.jsx Sheet.jsx Progress.jsx Toast.jsx
             EmptyState.jsx useToday.js useSubmit.js messages.js
src/pages/   Onboarding.jsx Home.jsx Transactions.jsx Goals.jsx Plan.jsx Settings.jsx
src/forms/   TransactionForm.jsx GoalForm.jsx BillForm.jsx BalanceForm.jsx PayScheduleForm.jsx
src/pwa/     UpdatePrompt.jsx InstallStep.jsx
tests/       unit tests mirror src/money and src/data; tests/e2e/ holds Playwright
```

---

### Task 1: Project foundation

**Files:** Create `package.json`, `vite.config.js`, `playwright.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `.gitignore`, `tests/e2e/smoke.spec.js`

**Produces:** scripts `dev`, `build`, `preview`, `test` (`vitest run`), `e2e` (`playwright test`). Tailwind color names: `page card ink quiet line action on-action alert leaf lime gold orange crimson`.

- [ ] **Step 1:** `git init`, scaffold Vite React (JavaScript), install the stack and test tools above. Resolve version conflicts by lowering the newer package, never with `--force`. Commit the lockfile.
- [ ] **Step 2:** Configure Playwright: run against `npm run build && npm run preview`, `fullyParallel: true`, projects `Pixel 7` (Chromium) and `iPhone 15` (WebKit), timezone `Asia/Manila`.
- [ ] **Step 3: Failing test**

```js
test('opens with the OWL title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('OWL')
  await expect(page.getByRole('main')).toBeVisible()
})
```

- [ ] **Step 4:** Run `npm run e2e`. Expected: FAIL on the title.
- [ ] **Step 5:** Add theme colors as CSS variables in `src/index.css`, light by default and dark under `[data-theme="dark"]`, exposed with Tailwind `@theme inline`. Import both fonts. Render an empty `<main>`.
- [ ] **Step 6:** Run `npm run e2e`. Expected: PASS on both projects.
- [ ] **Step 7:** Commit `chore: set up OWL project`.

### Task 2: Amounts and dates

**Files:** Create `src/money/amount.js`, `src/money/dates.js`. Test `tests/money/amount.test.js`, `tests/money/dates.test.js`

**Produces:**
- `parseAmount(text, currency) -> { ok: true, value } | { ok: false, reason: 'empty'|'not_a_number'|'too_many_decimals'|'zero'|'too_large' }`. Largest value: 99,999,999,999 minor units.
- `formatAmount(minor, currency) -> string`, `minorUnits(currency) -> 100 | 1 | 1000`, read from `Intl.NumberFormat`
- `localDate(date = new Date())`, `addDays(day, n)`, `daysBetween(a, b)`, `dayInMonth(year, month, day)` with month 1 to 12, clamped to the month's last day
- `periodRange(kind, day) -> { start, end }` for `'weekly'` (Monday start) and `'monthly'`

- [ ] **Step 1: Failing tests**

```js
test.each([['1,250.50', 125050], ['₱500', 50000], [' 12.3 ', 1230]])('reads %s', (t, value) =>
  expect(parseAmount(t, 'PHP')).toEqual({ ok: true, value }))
test.each([['12.345', 'too_many_decimals'], ['0', 'zero'], ['', 'empty'], ['-5', 'not_a_number'],
  ['1.2.3', 'not_a_number'], ['1000000000', 'too_large']])('refuses %s', (t, reason) =>
  expect(parseAmount(t, 'PHP')).toEqual({ ok: false, reason }))
test('yen has no decimals', () => expect(parseAmount('500', 'JPY').value).toBe(500))

test('uses the local day just after midnight', () =>       // TZ=Asia/Manila
  expect(localDate(new Date('2026-12-30T16:30:00Z'))).toBe('2026-12-31'))
test('crosses a year', () => expect(addDays('2026-12-30', 3)).toBe('2027-01-02'))
test('clamps February', () => expect(dayInMonth(2027, 2, 30)).toBe('2027-02-28'))
test('week starts Monday', () =>
  expect(periodRange('weekly', '2027-01-03')).toEqual({ start: '2026-12-28', end: '2027-01-03' }))
```

- [ ] **Step 2:** Set `TZ=Asia/Manila` for Vitest in `vite.config.js`. Run `npx vitest run tests/money`. Expected: FAIL, modules missing.
- [ ] **Step 3:** Implement. Parse amounts from string parts, not by multiplying a float. Do day arithmetic with `Date.UTC`.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add amount and date rules`.

### Task 3: Schedules

**Files:** Create `src/money/schedule.js`. Test `tests/money/schedule.test.js`

**Consumes:** Task 2 dates.

**Produces:**
- `occurrences(schedule, from, to) -> string[]`, inclusive, sorted, never before `anchor` or after `until`; `[]` for irregular
- `nextPayday(paySchedules, closedDates: Set, today) -> string | null`
- `unansweredPaydays(paySchedules, closedDates: Set, today) -> string[]`, oldest first
- `unpaidDueDates(bill, paidDates: Set, through) -> string[]`
- `changeSchedule(schedules, next, today, lastSettled: string | null) -> schedule[]`; throws `OwlError('date_already_settled')` if `next.anchor <= lastSettled`

- [ ] **Step 1: Failing tests**

```js
const twice = { kind: 'twice_monthly', anchor: '2027-01-15', days: [15, 30], until: null }
const monthly = (day, anchor) => ({ kind: 'monthly', anchor, days: [day], until: null })

test('twice a month clamps in February', () =>
  expect(occurrences(twice, '2027-01-01', '2027-02-28'))
    .toEqual(['2027-01-15', '2027-01-30', '2027-02-15', '2027-02-28']))
test('day 31 returns after a short month', () =>
  expect(occurrences(monthly(31, '2027-01-31'), '2027-01-01', '2027-04-30'))
    .toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']))
test('biweekly counts from its anchor', () =>
  expect(occurrences({ kind: 'biweekly', anchor: '2027-01-08', until: null }, '2027-01-09', '2027-02-05'))
    .toEqual(['2027-01-22', '2027-02-05']))
test('yearly Feb 29 becomes Feb 28', () =>
  expect(occurrences({ kind: 'yearly', anchor: '2028-02-29', until: null }, '2029-01-01', '2029-12-31'))
    .toEqual(['2029-02-28']))
test('next payday is after today and skips one confirmed early', () => {
  expect(nextPayday([twice], new Set(), '2027-01-15')).toBe('2027-01-30')
  expect(nextPayday([twice], new Set(['2027-01-30']), '2027-01-28')).toBe('2027-02-15')
})
test('lists missed paydays oldest first', () =>
  expect(unansweredPaydays([twice], new Set(), '2027-01-30')).toEqual(['2027-01-15', '2027-01-30']))
test('bill keeps overdue dates, drops paid and skipped', () => {
  const bill = { schedules: [monthly(5, '2027-01-05')], skipped: ['2027-02-05'], stoppedOn: null }
  expect(unpaidDueDates(bill, new Set(['2027-01-05']), '2027-04-10')).toEqual(['2027-03-05', '2027-04-05'])
})
test('stopped bill keeps only dates up to the stop', () => {
  const bill = { schedules: [monthly(5, '2027-01-05')], skipped: [], stoppedOn: '2027-01-20' }
  expect(unpaidDueDates(bill, new Set(), '2027-04-10')).toEqual(['2027-01-05'])
})
test('schedule change keeps overdue, replaces upcoming', () => {
  const schedules = changeSchedule([monthly(5, '2027-01-05')], monthly(10, '2027-02-10'), '2027-01-20', null)
  expect(unpaidDueDates({ schedules, skipped: [], stoppedOn: null }, new Set(), '2027-03-31'))
    .toEqual(['2027-01-05', '2027-02-10', '2027-03-10'])
})
test('new date cannot repeat a settled one', () =>
  expect(() => changeSchedule([monthly(5, '2027-01-05')], monthly(3, '2027-02-03'), '2027-01-20', '2027-02-05'))
    .toThrow('date_already_settled'))
```

- [ ] **Step 2:** Run `npx vitest run tests/money/schedule.test.js`. Expected: FAIL.
- [ ] **Step 3:** Create `src/data/errors.js` with `class OwlError extends Error` (`message` and `code` are the code). Implement. `changeSchedule` ends the current schedule at the later of `lastSettled` and `min(today, next.anchor − 1 day)`.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add pay and bill schedules`.

### Task 4: Ledger, budgets and goals

**Files:** Create `src/money/ledger.js`, `budgets.js`, `goals.js`, `categories.js`. Test one file each in `tests/money/`, plus the helper `tests/tx.js` exporting `tx(type, amount, extra)`

**Produces:**
- `latestCheck(txs)` by `seq`; `cashBalance(txs) -> number | null` (null without a check); `setAside(txs)`; `goalBalance(txs, goalId)`
- `defaultCheckId(date, txs) -> id | null`: the newest check dated on or before `date`. A record is "already included" when its `checkId` is not the latest check's.
- `periodTotals(txs, { start, end }) -> { income, spent, fromGoals }`, where `spent` = expenses − refunds
- `budgetUsage(txs, budgets, range, noticeAt) -> [{ id, limit, spent, left, percent, level: 'ok'|'near'|'over' }]`
- `homeBudget(usage) -> item | null`: overall, else highest percent, else null
- `requiredPace(goal, balance, today) -> { perDay, perWeek, perMonth } | 'overdue' | null`
- `INCOME_CATEGORIES`, `EXPENSE_CATEGORIES`, `GOAL_CATEGORIES`

- [ ] **Step 1: Failing tests**

```js
const c1 = tx('balance_check', 500000, { id: 'c1', seq: 1, date: '2026-12-30' })
const c2 = tx('balance_check', 400000, { id: 'c2', seq: 2, date: '2027-01-10' })

test('no check means no balance', () => expect(cashBalance([tx('expense', 50000)])).toBeNull())
test('expense logged before the first check is already included', () =>
  expect(cashBalance([tx('expense', 50000, { checkId: null }), c1])).toBe(500000))
test('income, refund and expense move cash; goals do not', () =>
  expect(cashBalance([c1, tx('income', 100000, { checkId: 'c1' }), tx('refund', 5000, { checkId: 'c1' }),
    tx('expense', 30000, { checkId: 'c1' }), tx('goal_in', 200000, { goalId: 'g' })])).toBe(575000))
test('a new check includes everything before it', () =>
  expect(cashBalance([c1, tx('expense', 30000, { checkId: 'c1' }), c2])).toBe(400000))
test('default check follows the date', () => {
  expect(defaultCheckId('2026-12-29', [c1, c2])).toBeNull()
  expect(defaultCheckId('2027-01-09', [c1, c2])).toBe('c1')
  expect(defaultCheckId('2027-01-10', [c1, c2])).toBe('c2')
})

const jan = { start: '2027-01-01', end: '2027-01-31' }
test('goal purchase shows in Out but not in the budget', () => {
  const txs = [tx('expense', 3000000, { category: 'shopping', date: '2027-01-05', pairId: 'p' }),
    tx('goal_out', 2500000, { goalId: 'g', date: '2027-01-05', pairId: 'p' })]
  expect(periodTotals(txs, jan)).toEqual({ income: 0, spent: 3000000, fromGoals: 2500000 })
  expect(budgetUsage(txs, [{ id: 'shopping', limit: 1000000 }], jan, 80)[0])
    .toMatchObject({ spent: 500000, left: 500000, percent: 50, level: 'ok' })
})
test('budget levels and refunds', () => {
  const at = (spent, refund = 0) => budgetUsage([tx('expense', spent, { category: 'food', date: '2027-01-05' }),
    ...(refund ? [tx('refund', refund, { category: 'food', date: '2027-01-06' })] : [])],
    [{ id: 'food', limit: 100000 }], jan, 80)[0]
  expect(at(79900).level).toBe('ok')
  expect(at(80000).level).toBe('near')
  expect(at(100000).level).toBe('over')
  expect(at(10000, 20000).spent).toBe(0)
})
test('goal pace', () => {
  const goal = { target: 100000, targetDate: '2027-01-31', status: 'active' }
  expect(requiredPace(goal, 40000, '2027-01-01')).toEqual({ perDay: 2000, perWeek: 14000, perMonth: 60000 })
  expect(requiredPace(goal, 40000, '2027-02-01')).toBe('overdue')
  expect(requiredPace({ ...goal, status: 'paused' }, 40000, '2027-01-01')).toBeNull()
  expect(requiredPace(goal, 100000, '2027-02-01')).toBeNull()
})
```

- [ ] **Step 2:** Run `npx vitest run tests/money`. Expected: the new files FAIL.
- [ ] **Step 3:** Implement. Pace rounds up and never exceeds the amount remaining; a target date of today counts as one day. Percent compares unrounded values.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: calculate balances, budgets and goals`.

### Task 5: Safe to spend

**Files:** Create `src/money/safeToSpend.js`. Test `tests/money/safeToSpend.test.js`

**Consumes:** `cashBalance`, `setAside`, `nextPayday`, `unpaidDueDates`, `minorUnits`

**Produces:** `safeToSpend({ transactions, bills, paydays, settings, today })` returns `null` without a balance check, otherwise `{ amount, perDay, days, start, end, basis: 'payday'|'thirty_days', cash, setAside, bills: [{ billId, name, dueDate, amount }] }`. `perDay` is null when `amount <= 0`.

- [ ] **Step 1: Failing tests.** `state(overrides)` is a local helper with ₱12,000 cash, ₱3,000 in a goal, one ₱4,500 bill due 2027-01-10, pay on the 15th and 30th, today 2027-01-06.

```js
test('matches the design example', () => expect(safeToSpend(state())).toMatchObject({
  amount: 450000, perDay: 50000, days: 9, start: '2027-01-06', end: '2027-01-14', basis: 'payday' }))
test('ignores a bill due on payday', () => expect(safeToSpend(state({ billDue: '2027-01-15' })).amount).toBe(900000))
test('counts an overdue bill', () => expect(safeToSpend(state({ billDue: '2027-01-02' })).amount).toBe(450000))
test('unanswered payday today adds nothing and looks to the next one', () =>
  expect(safeToSpend(state({ today: '2027-01-15' }))).toMatchObject({ end: '2027-01-29', amount: 450000 }))
test('no payday uses 30 days', () =>
  expect(safeToSpend(state({ paySchedules: [] }))).toMatchObject({ days: 30, end: '2027-02-04', basis: 'thirty_days' }))
test('per day rounds down to a whole peso', () =>
  expect(safeToSpend(state({ cash: 1200100 })).perDay).toBe(50000))
test('short has no daily amount', () =>
  expect(safeToSpend(state({ cash: 670000 }))).toMatchObject({ amount: -80000, perDay: null }))
test('no balance yet', () => expect(safeToSpend(state({ cash: null }))).toBeNull())
```

- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: calculate safe to spend`.

### Task 6: Database and transaction actions

**Files:** Create `src/data/db.js`, `transactions.js`, `settings.js`. Test `tests/data/transactions.test.js`

**Produces:**
- `db`, a Dexie database named `owl`, version 1, with the six tables above
- `addTransaction(input) -> id`. `input.included` (boolean, optional) overrides the default check: `false` uses the latest check.
- `updateTransaction(id, changes)`, `deleteTransaction(id) -> undoToken`, `undoDelete(undoToken)`
- `addBalanceCheck({ amount, date }) -> id`, `getSettings()`, `saveSettings(changes)`
- Error codes: `invalid_amount`, `future_date`, `not_found`, `goal_below_zero`, `not_latest_check`, `currency_locked`

- [ ] **Step 1: Failing tests**, using fake-indexeddb and a cleared database before each. Name and assert:
  - `late first balance is exact`: add a 50000 expense, then a check of 500000; cash is 500000.
  - `backdated expense is included by default`: check dated 2026-12-30, expense dated 2026-12-29; cash unchanged. With `included: false`, cash drops by its amount.
  - `editing an included amount leaves cash alone`; `changing its date applies the default again`.
  - `deleting the latest check moves its records to the previous one`: 500000, expense 30000, check 400000, expense 10000, delete that check; cash is 460000. Undo gives 390000.
  - `an older check cannot be deleted`: rejects `not_latest_check`.
  - `saving a record deleted elsewhere is refused`: rejects `not_found` and the table stays empty.
  - `rejects a future date`, `rejects zero and fractional amounts`, `currency locks after the first transaction`.
- [ ] **Step 2:** Run `npx vitest run tests/data`. Expected: FAIL.
- [ ] **Step 3:** Implement. IDs use `crypto.randomUUID()`. Every action validates inside one `db.transaction('rw', ...)`. An undo token holds the previous copies of all rows changed. After any write or undo that touches goals, a negative goal balance aborts the transaction.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: store transactions safely`.

### Task 7: Payday, bill, goal and budget actions

**Files:** Create `src/data/paydays.js`, `bills.js`, `goals.js`, `budgets.js`. Modify `src/data/transactions.js`. Test one file each in `tests/data/`

**Produces:**
- Paydays: `confirmPayday({ paydayDate, amount, date })`, `missPayday(date)`, `snoozePayday(today)`, `paydayForIncome(date) -> paydayDate | null`, `changePaySchedule(schedule, today)`
- Bills: `saveBill(bill)`, `payBill({ billId, dueDate, amount, date, included })`, `skipBill(billId, dueDate)`, `stopBill(billId, today)`, `changeBillSchedule(billId, schedule, today)`
- Goals: `saveGoal(goal)`, `addToGoal({ goalId, amount, date })`, `takeFromGoal({ goalId, amount, date })`, `buyFromGoal({ goalId, fromGoal, expense })`, `updatePurchase(pairId, { fromGoal, expense })`, `archiveGoal(id)`, `deleteGoal(id)`
- Budgets: `setBudget(id, limit | null)`
- Error codes: `payday_closed`, `bill_already_paid`, `more_than_unassigned`, `more_than_goal`, `goal_has_money`, `goal_has_history`, `needs_balance`

- [ ] **Step 1: Failing tests.** Name and assert:
  - `confirming twice at once records one salary`: `Promise.allSettled` of two calls gives one income and one `payday_closed`.
  - `paying twice at once records one expense`: same shape with `bill_already_paid`.
  - `income form matches`: returns the oldest unanswered payday; otherwise the next one when 7 days away or less; null at 8 days.
  - `deleting salary reopens its payday`; `undo closes it again`.
  - `deleting a bill payment makes it unpaid`.
  - `changing pay schedule closes unanswered dates` as `schedule_changed` and keeps received ones.
  - `adding above unassigned is refused`; `adding without a balance check is refused`.
  - `buying from a goal`: goal 2500000, expense 3000000, fromGoal 2500000; cash drops 3000000, set aside drops 2500000, two rows share a `pairId`. Deleting either removes both; undo restores both.
  - `fromGoal cannot exceed the goal or the price`: rejects `more_than_goal`.
  - `goal with money cannot be archived`; `goal with history cannot be deleted`; `deleting a contribution already used is refused` with `goal_below_zero`.
- [ ] **Step 2:** Run `npx vitest run tests/data`. Expected: FAIL.
- [ ] **Step 3:** Implement. Check for an existing payday or payment inside the write transaction; that is what stops duplicates. `updateTransaction` on a paired record rejects unless called by `updatePurchase`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add payday, bill, goal and budget actions`.

### Task 8: Backup, restore and reset

**Files:** Create `src/data/backup.js`, `src/data/storage.js`. Test `tests/data/backup.test.js`

**Produces:**
- `createBackup() -> { filename: 'owl-backup-YYYY-MM-DD.json', text }` with content `{ app: 'owl', formatVersion: 1, exportedAt, tables }`
- `readBackup(text) -> { ok: true, data, counts } | { ok: false, reason: 'not_owl'|'newer_version'|'damaged' }`
- `restoreBackup(data)`, `resetAll()`, `markExported()`
- `backupDue({ settings, lastChangeAt, today }) -> boolean`
- `keepStorage() -> 'granted'|'denied'|'unsupported'`

- [ ] **Step 1: Failing tests.** Name and assert:
  - `backup then restore returns identical tables`, compared row by row for all six tables.
  - `refuses` non-JSON and other apps (`not_owl`), `formatVersion: 2` (`newer_version`), and as `damaged`: a missing table, a fractional amount, an invalid date, a duplicate ID, a goal, bill or check link to a missing row, and a negative goal balance.
  - `a failed restore changes nothing`: force the last table write to throw; the original rows remain.
  - `nudge`: false at 14 days after the last export, true at 15 with changes, false without changes, false while dismissed; true 14 days after first use with no export.
- [ ] **Step 2:** Run the file. Expected: FAIL.
- [ ] **Step 3:** Implement. Check everything before opening the write transaction. Clear and refill all tables in one transaction.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add backup and restore`.

### Task 9: App shell and shared controls

**Files:** Create everything in `src/ui/`. Modify `src/App.jsx`. Test `tests/e2e/shell.spec.js`

**Produces:**
- Routes `/`, `/transactions`, `/goals`, `/plan`, `/settings`, `/welcome`
- `useToday() -> string`, refreshed at local midnight and on `visibilitychange`
- `useSubmit(action) -> { submit, saving, error }`, which ignores calls while saving
- `showToast({ text, undo })`, `messageFor(code) -> string` covering every error code in Tasks 3 to 8 and every `parseAmount` reason

- [ ] **Step 1: Failing tests:** phone shows a bottom bar with Home, List, Add, Goals, Plan; 1280px shows a left sidebar and no bottom bar; every control is reachable by keyboard; with Playwright's clock moved past midnight, a page showing `useToday()` updates.
- [ ] **Step 2:** Run `npx playwright test shell`. Expected: FAIL.
- [ ] **Step 3:** Read the `frontend-design` skill, then implement. Pad fixed bars with `env(safe-area-inset-*)`. `Sheet` uses the native `<dialog>`. Toasts use `role="status"` and stay 6 seconds. Respect reduced motion through Motion's `MotionConfig reducedMotion="user"`.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add app shell`.

### Task 10: The owl (owner approval needed)

**Files:** Create `src/owl/Owl.jsx`, `src/owl/mood.js`, `public/icon.svg` and PNG icons at 180, 192, 512 and 512 maskable. Test `tests/owl/mood.test.js`

**Produces:** `<Owl mood size />`, decorative by default (`aria-hidden`); `moodFor({ onboarding, justSaved, shortfall, budgetLevel }) -> 'thinking'|'happy'|'concerned'|'resting'`

- [ ] **Step 1:** Draw one original resting owl as SVG: crimson feathers, cream face, golden chest, plum spots and wing tips, large dark eyes with amber rims, rounded body, ear tufts.
- [ ] **Step 2:** **Stop and show the owner the drawing at 48, 120 and 320px on light and dark.** Continue only after approval. Tasks 11 to 14 may proceed with the unapproved drawing.
- [ ] **Step 3: Failing test** for the order: onboarding gives thinking; then justSaved gives happy; then shortfall, or a budget `near` or `over`, gives concerned; otherwise resting.
- [ ] **Step 4:** Implement `moodFor` and swap eyelids, brows, beak and wings per mood. Export the icons.
- [ ] **Step 5:** Run `npx vitest run tests/owl`. Expected: PASS. Commit `feat: add the owl`.

### Task 11: Onboarding and Home

**Files:** Create `src/pages/Onboarding.jsx`, `Home.jsx`, `src/forms/BalanceForm.jsx`, `PayScheduleForm.jsx`, `BillForm.jsx`, `src/pwa/InstallStep.jsx`. Test `tests/e2e/onboarding.spec.js`, `home.spec.js`

**Consumes:** `safeToSpend`, `periodTotals`, `homeBudget`, all payday and bill actions, `keepStorage`, `backupDue`

- [ ] **Step 1: Failing tests:**
  - Complete onboarding with ₱12,000 now, ₱3,000 of it savings, twice-a-month pay and a ₱4,500 bill: Home shows ₱4,500 and a goal "My savings" with ₱3,000.
  - Skip every step: Home shows "Add how much you have now" and no number.
  - Setup on a payday asks if that pay is already included; Yes shows no salary prompt.
  - "How is this calculated?" lists cash, goals and each bill by name.
  - Double-clicking "Yes" on the salary prompt adds one income. "Not yet" hides it until the clock reaches the next day.
  - Cash ₱6,700 shows "₱800 short until payday" with "Review bills" and "Move money from a goal", and no daily amount.
  - iPhone, not installed: the install step comes before any data step, with "Continue without installing".
- [ ] **Step 2:** Run `npx playwright test onboarding home`. Expected: FAIL.
- [ ] **Step 3:** Implement to the design's Home sketch, in this order: Safe to spend, salary prompt, this month, next bill, goal, budget left, backup nudge, recent five transactions. The salary prompt also offers "Didn't happen". When cash is below zero, show "Correct my balance", which opens `BalanceForm`. Write onboarding in one database transaction at the end, then call `keepStorage()`. Use the jungle scene, drawn as original SVG, only in onboarding and empty states.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add onboarding and home`.

### Task 12: Add form and Transactions

**Files:** Create `src/forms/TransactionForm.jsx`, `src/pages/Transactions.jsx`. Test `tests/e2e/transactions.spec.js`

- [ ] **Step 1: Failing tests:**
  - From Home: tap Add, type `250`, tap Food, tap Save. "Saved" appears and Safe to spend falls by ₱250.
  - A date before the balance check shows "Already included in the ₱12,000 you entered on ..." switched on.
  - Income near a payday shows "This is my Jan 15 pay" switched on; saving removes the salary prompt.
  - Force the write to fail: the typed amount remains and an error shows; no "Saved".
  - Delete, then Undo: the record and balance return.
  - Search text, type, category and date filters combine; clearing them restores the list.
- [ ] **Step 2:** Run `npx playwright test transactions`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use `inputmode="decimal"`. Remember the last payment method (cash, e-wallet, card, bank transfer, other) from the newest expense. Group by day, newest first, and render 100 rows at a time with "Show more".
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add and find transactions`.

### Task 13: Goals and Plan

**Files:** Create `src/pages/Goals.jsx`, `Plan.jsx`, `src/forms/GoalForm.jsx`. Test `tests/e2e/goals.spec.js`, `plan.spec.js`

- [ ] **Step 1: Failing tests:**
  - Add a goal and ₱500: progress shows the amount and percent; cash is unchanged; Safe to spend falls by ₱500.
  - An amount that makes Safe to spend negative warns and still allows saving; more than unassigned is blocked with the available amount.
  - "Use this money" records the purchase; "Out" says "includes ₱... from goals".
  - A goal without a target shows its balance and no percent.
  - Pay, skip and stop a bill; a schedule change keeps the overdue one.
  - A Food budget at 80% shows its remaining amount, period and next step in text.
- [ ] **Step 2:** Run `npx playwright test goals plan`. Expected: FAIL.
- [ ] **Step 3:** Implement. Plan has two tabs, Budget and Bills. Goals show history, pace, pause and complete; a goal past its date asks for a new one.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add goals, budgets and bills`.

### Task 14: Settings

**Files:** Create `src/pages/Settings.jsx`. Test `tests/e2e/settings.spec.js`

- [ ] **Step 1: Failing tests:**
  - Export, reset by typing RESET, restore the downloaded file: Home shows the same number as before.
  - Restore shows counts and offers an export before replacing. A damaged file shows a reason and keeps current data.
  - Currency is locked after a transaction and says why.
  - Theme follows the device, and a chosen theme survives a reload.
  - Settings shows whether the browser protects storage, and the last export date.
- [ ] **Step 2:** Run `npx playwright test settings`. Expected: FAIL.
- [ ] **Step 3:** Implement names, currency, pay schedule, usual salary, balance correction, budget period, notice level, theme, backup, restore and reset. The export screen says anyone with the file can read it.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add settings and backup screens`.

### Task 15: Offline and updates

**Files:** Modify `vite.config.js`. Create `src/pwa/UpdatePrompt.jsx`. Test `tests/e2e/offline.spec.js`

- [ ] **Step 1: Failing tests** (Chromium only): after the first load, go offline, reload, open every page, add an expense and reload; it is still there and "Offline, still saving on this device" shows. No request leaves the app's own address during a full session.
- [ ] **Step 2:** Run `npx playwright test offline`. Expected: FAIL.
- [ ] **Step 3:** Configure `registerType: 'prompt'`, manifest (`name: 'OWL'`, `display: 'standalone'`, theme `#244E35`, background `#F7F0D9`, `start_url: '/'`), and precache `js,css,html,svg,png,woff2`. "Update ready" reloads only on tap, and is hidden while a form is open.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** By hand: build, open, change visible text, rebuild; confirm the prompt appears, waits for an open form, and data remains. Commit `feat: work offline`.

### Task 16: Release check

**Files:** Create `tests/e2e/accessibility.spec.js`, `README.md`

- [ ] **Step 1:** Add an axe WCAG A and AA scan of every page and open form in both themes. Expected: zero violations; fix any found.
- [ ] **Step 2:** Run the `design:accessibility-review` skill, and check keyboard-only use, 200% text size and reduced motion.
- [ ] **Step 3:** Load 5,000 transactions through a restored backup. Home and Transactions must be usable within 1 second on the test computer.
- [ ] **Step 4:** Run `npm test`, `npm run build` and `npm run e2e`. Expected: all pass.
- [ ] **Step 5:** **Owner needed:** publish to a temporary HTTPS address and test install, offline use, close, reopen, export and restore on a real Android phone and iPhone. On iPhone, note whether Safari data appears in the installed app.
- [ ] **Step 6:** **Owner needed:** choose the permanent address before inviting users.
- [ ] **Step 7:** Write README: what OWL is, run, test, build, and how backup works. Commit `docs: add README`.
