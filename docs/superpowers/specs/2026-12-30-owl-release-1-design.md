# OWL Release 1: design

Date: 2026-12-30. Status: waiting for the owner's approval.

The app was renamed from OWL to **Owllet** on 2026-12-30. This document keeps the original name.

Source: `OWL_Brandkit_and_Updated_Claude_Prompt.pdf` ("the brief"). Where this document and the brief differ, this document wins for Release 1. Items marked **(my call)** were not decided by the owner.

## Intent

OWL is a savings and budgeting app that works offline, with a friendly red owl. Release 1 is for **real people using it every day, mostly on phones** (owner's decision). They must be able to trust the numbers and not lose their data.

It should answer one question in a few seconds: **"How much can I safely spend before my next payday?"**

### Goals

- Record an expense in under 10 seconds.
- Every number can be explained by tapping it.
- Works fully offline after the first load.
- A user who changes phones can restore everything from a backup file.

### Not in Release 1

- Release 2: XP, levels, quests, achievements, streaks, growing forest, remaining owl expressions.
- Release 3: analytics page, savings rate, health score, reminders and notifications, sound.
- Not planned: accounts, cloud sync, bank connections, several currencies at once, app lock, encrypted backups.

Pages that are not built are not shown in the menu.

### What would make it a failure

- A wrong or unexplained balance.
- Lost records.
- Making someone feel judged for low income, spending or a missed day.

## Approaches

1. **One transaction list, balances calculated from it (recommended).** Edits and deletes correct every number automatically. Totals are recalculated on read, which is fast enough for years of personal records.
2. **Separate income, expense and savings tables, as the brief's data model lists.** Closer to the brief, but conflicts with its own "one ledger" rule and makes double counting easy.
3. **Accounts with cloud sync.** Best protection against a lost phone, but needs a server, sign-in and privacy duties. The brief rules it out for the first release.

## Constraints

- React, Vite, JavaScript, Tailwind CSS, React Router, Dexie, Motion, Lucide, vite-plugin-pwa. Recharts waits for Release 3.
- No server. No user data leaves the device unless the user exports it.
- Fonts are bundled so they work offline: Manrope for the interface, Fredoka for short playful headings.
- New project. No existing OWL code was found.

## Money rules

### Transactions

Amounts are stored as whole minor units (centavos), always positive. Dates are local calendar dates (`YYYY-MM-DD`), never in the future.

| Type | Cash | Set aside for goals |
|---|---|---|
| `balance_check` (the real amount the user says they have) | sets it | |
| `income` | + | |
| `expense` | − | |
| `refund` | + | |
| `goal_in` | | + |
| `goal_out` | | − |

- **Cash** = the latest balance check + everything that counts on top of it. It may go below zero; OWL then offers "Correct my balance".
- **Set aside** = sum of the goals column.
- **Unassigned** = cash − set aside.
- Moving money to or from a goal never changes cash, income or expenses.
- A refund lowers spending in its category, in the period of the refund's date. It is not income.
- **Balance checks (my call).** The first one is "How much do you have now?"; later ones are "Correct my balance". Each shows the difference it made and is not income or an expense.
  - Everything already recorded is included in a new check. This also covers a user who logs expenses first and enters a balance later.
  - Each cash transaction stores which check it counts on top of. New ones use the latest check.
  - If a new transaction is dated **before** the latest check's day, the form shows "Already included in the ₱5,000 you entered on Dec 30", switched on. It then counts as spending or income but does not change cash. Dated the same day or later, it changes cash.
  - Editing the amount of an included transaction does not change cash. Changing its date shows the same switch again.
  - Only the latest check can be deleted. What counted on top of it then counts on top of the previous one.
- Goals can receive money only after the first balance check.

### Safe to spend

```
Safe to spend = cash − set aside − unpaid bills due in the window
Per day       = safe to spend ÷ days in the window, rounded down to a whole currency unit
```

- **Window:** today through the day before the next payday. Next payday = the first scheduled payday after today that is not already confirmed.
- **No fixed payday** (irregular, or skipped): today plus the next 29 days, labelled "next 30 days".
- Unpaid bills include overdue ones.
- Expected salary is never included until confirmed.
- Tapping the number shows this calculation line by line, including each bill.
- **Below zero:** show "₱800 short until payday" with two actions: review bills, or move money back from a goal. No per-day figure.
- Until there is a balance check, show "Add how much you have now" instead of a number.
- Budgets do not change this number. They are a separate guide.

### Paydays

- Schedules: weekly, every two weeks, **twice a month**, monthly, irregular. Twice a month (such as the 15th and 30th) is added because it is common in the Philippines and is not the same as every two weeks.
- Weekly and every-two-weeks schedules count from a known payday. For days 29 to 31, shorter months use their last day.
- On or after a scheduled payday, the dashboard asks **"Did your salary arrive?"** with the expected amount filled in and editable.
  - **Yes:** records income, then offers to set some aside for goals.
  - **Not yet:** asks again the next day. The window still uses the following payday, so the number stays cautious.
  - **Didn't happen:** closes that payday without recording income.
- **First payday (my call):** prompts start with the first payday after setup. If setup happens on a payday, OWL asks whether that pay is already in the amount entered.
- **Salary entered through the income form:** if a payday is unanswered, or the next one is within 7 days, the form shows "This is my Jan 15 pay", switched on. Saving closes the oldest unanswered payday, otherwise the next one.
- Deleting income linked to a payday reopens that payday.
- **Changing the schedule** asks for the next payday and applies from then. Older unanswered paydays are closed; answered ones stay as they were.
- Missed paydays are asked about oldest first, one at a time.
- This moves from Release 2 to Release 1 because Safe to spend depends on it.

### Bills

- A bill has a name, usual amount, category, **next unpaid due date** and schedule: once, weekly, monthly or yearly. Due dates start there, so adding an old bill never creates past ones.
- **Paid** creates an expense linked to that bill and due date, with an editable amount. Deleting that expense makes the bill unpaid again.
- **Skip this one** removes one due date. **Stop** ends the bill but keeps its history.
- Changing the usual amount affects unpaid due dates only.
- **Changing the schedule** asks for the next due date, which must be after the last paid or skipped one. Overdue dates stay; upcoming dates are replaced; paid history does not change.

### Goals

- A goal has a title, target, optional target date, priority and category. It can be paused, completed, edited or archived.
- Balance = its `goal_in` − its `goal_out`. It cannot go below zero, including through edits or deletes; OWL explains why and blocks the change.
- Adding to a goal cannot exceed unassigned cash. If it would push Safe to spend below zero, OWL warns but allows it.
- **Use this money** records a `goal_out` and an expense together, so buying the goal item is counted once. The user chooses how much comes from the goal, up to its balance; the rest comes from unassigned cash. The pair is edited, deleted and undone as one.
- A goal with money left must have it moved back before archiving. Goals with history are archived, not deleted.
- With a target date, OWL shows the amount needed per day, week and month. Paused goals show none. An overdue goal asks for a new date.

### Budgets

- One budget period for the whole app: weekly (starts Monday) or monthly (calendar month). An optional overall limit and optional category limits.
- The part of a purchase paid from a goal does not use up a budget, since it was saved for. It still appears in "Out", labelled "includes ₱30,000 from goals". **(my call)**
- "Budget left" on Home shows the overall limit. Without one, it shows the category closest to its limit, by name. With no budgets it is hidden.
- Used = (expenses − refunds) ÷ limit, never shown below zero. Limits continue each period until changed.
- Notice at 80% (editable) and at 100%, stating the amount, period and a next step.

## Data

Stored in IndexedDB through Dexie. Every record has a stable ID, `createdAt` and `updatedAt`.

| Table | Holds |
|---|---|
| `transactions` | type, amount, date, category, description, note, payment method, optional links to a balance check, goal, bill due date, payday or paired transaction |
| `goals`, `bills`, `budgets` | as above, with bill schedules kept by start date |
| `paydays` | how each scheduled payday was closed: received, didn't happen or schedule changed |
| `settings` | nickname, owl name, currency, pay schedule, usual salary, theme, notice level, last export. Pay schedules are kept by start date |

- Fixed income categories: salary, freelance, business, allowance, side hustle, investments, other.
- Fixed expense categories: food, transport, bills, shopping, entertainment, education, health, family, subscriptions, personal, other.
- Currency defaults to PHP and locks once any amount is saved, because OWL does not convert money. **(my call)**
- Actions that write several records succeed or fail together.
- "Saved" appears only after the write succeeds. If it fails, the form keeps what was typed and says so.
- Delete shows an Undo message for a few seconds.

## Protecting data

- **Backup:** one JSON file with every table, a format version and a date. The user is told the file is readable by anyone who has it.
- **Restore:** checks the whole file first, shows what it contains, offers to export current data, then replaces everything in one step. A bad file changes nothing. Files from older versions still work; files from newer versions are refused with an explanation.
- **Backup nudge:** a dashboard card when there are changes and the last export was over 14 days ago, or 14 days after first use if there was none. It can be dismissed for 7 days.
- **Reset:** offers an export, then requires typing RESET.
- OWL asks the browser to keep its storage, and Settings shows whether that was granted.
- **iPhone:** Safari can clear a website's data after about a week without use, and an installed app may not share data with the Safari tab. On iPhone, OWL therefore recommends installing **before** any data is entered. Users may continue without installing after a plain warning. Confirm this on a real iPhone.
- **Updates:** a new version shows "Update ready" and never reloads while a form is open.
- **Web address:** browser data belongs to one address. Changing it later would leave users with an empty app, so the final address must be chosen before real users start. It does not block building.

## Screens

Phone: bottom bar with Home, Transactions, **+**, Goals, Plan. Settings is at the top right. Desktop: left sidebar with the same pages. Plan holds Budget and Bills.

```
┌──────────────────────────────┐
│ Good morning, Ana    (owl) ⚙ │
│ ┌──────────────────────────┐ │
│ │ Safe to spend            │ │
│ │ ₱4,500                   │ │
│ │ about ₱500/day · 9 days  │ │
│ │ How is this calculated?  │ │
│ └──────────────────────────┘ │
│ Did your salary arrive?      │
│ [Yes, ₱15,000]   [Not yet]   │
│ This month  In 15,000        │
│             Out 6,200        │
│ Next bill   Internet, Jan 5  │
│ Goal        Laptop ▓▓▓░ 62%  │
│ Budget left ₱2,800           │
│ Recent transactions          │
├──────────────────────────────┤
│ Home   List   (+)  Goals Plan│
└──────────────────────────────┘
```

- **Onboarding:** meet and name the owl; how much money you have now, and how much of that is savings to keep apart; pay schedule and usual salary; bills. Each step can be skipped and edited later. The savings part goes into a first goal called "My savings", which needs no target. Existing money is never counted as income.
- **Add:** opens on Expense. Enter an amount, tap a category, save. The date is today and the payment method is the last one used. Income, refund and goal are one tap away.
- **Transactions:** grouped by day, with search and filters for type, category and dates.
- **First-use states:** each empty page has a short owl message and one clear action.
- **Offline:** a small "Offline, still saving on this device" label. Being offline is not treated as an error.

## Look and voice

- Finance screens stay clean: cream page, white cards, forest green buttons with white text. The jungle appears only in onboarding and empty states.
- Gold, lime, orange and leaf green are for fills only on light backgrounds, because text in those colors is too faint. Progress always shows its numbers too.
- Dark theme, checked for contrast: page `#0F2119`, card `#173B2A`, text `#F7F0D9`, quieter text `#C5D1B8`, field borders `#6F8F7C`, buttons lime `#B7C94A` with `#173B2A` text, alert text `#F2A0AE`. The theme follows the device unless changed.
- Status is never shown by color alone.
- **Owl:** one original vector drawing based on the reference: crimson feathers, cream face, golden chest, plum spots and wing tips, large dark eyes with amber rims. Release 1 has four expressions made by swapping parts: thinking, happy, concerned, resting. The owner approves the drawing before the expressions are made.
- The three reference images are not shipped in the app.
- Messages state the amount, period and next step, and never blame. "Your food budget has ₱200 left this week."

## Quality bar

- Automated tests for every money rule above, especially balance checks with backdated records, schedule changes, purchases from goals, month ends, twice-a-month pay, early and missed paydays, refunds, edits, deletes, negative results and restore.
- Browser tests at phone size for onboarding, adding an expense, confirming a salary, paying a bill, and backup then restore, including offline.
- Keyboard use, visible focus, screen reader labels, WCAG AA contrast, reduced motion, 44px touch targets.
- Before real users: install, use offline, close, reopen and restore on a real Android phone and a real iPhone.

## Left to the builder

Folder structure, component boundaries, database indexes, exact wording, small motion details, test tools, and layout details within the sketch.
