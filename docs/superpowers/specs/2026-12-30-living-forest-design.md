# Living forest: design

Date: 2026-12-30. Status: approved by the owner on 2026-12-31.

Builds on `2026-12-30-owl-release-1-design.md`. Where the two differ, this one wins. Items marked **(my call)** were not decided by the owner.

## Intent

The owner finds Owllet boring: it does not feel interactive or like a game. Diggy reacts to actions, but nothing people do adds up to anything they can see. Home looks the same on day 1 and day 100.

Owllet should feel like a small world that grows because the person looks after their money. It must stay a finance app that people can trust.

### Goals

- Opening the app shows progress at once, before reading a number.
- Every helpful action visibly changes something that is still there tomorrow.
- There is a small, reachable reason to open the app each day.
- Safe to spend is still readable within a few seconds of opening the app.

### Not goals

- Real money purchases, ads, leaderboards, sharing or accounts.
- Three.js or a new animation library. The forest is drawn in SVG, like Diggy.

### What would make it a failure

- Someone records a fake expense, or spends more, to earn points.
- Someone with little money, or who misses a week, feels judged or loses something.
- A money figure becomes harder to find, or wrong.

## Approaches

1. **Home becomes the forest (chosen by the owner, 2026-12-30).** Progress is seen every time the app opens. It needs the most drawing work.
2. **A separate Forest page.** Quickest and safest, but Home stays plain and the forest is easy to forget.
3. **An adventure map.** Feels most like a game, but suits one goal at a time and pushes the money into a corner.

The chosen approach changes one earlier rule: the jungle now also appears at the top of Home. Numbers stay on plain cards. List, Plan and Settings stay clean.

## Three parts

Each part is its own release, used by the owner before the next one is built. Version numbers are **(my call)**.

| Part | Version | Holds |
|---|---|---|
| 1. The forest and rewards | 1.1.0 | Forest Home, goal trees, points, levels, daily quests, Diggy's speech |
| 2. Reasons to come back | 1.2.0 | Badges, decorations and outfits to choose, weekly chest, time of day, weather, visitors |
| 3. Small details everywhere | 1.3.0 | Category icons, number pad, flying coins, counting numbers, pressable buttons, sound, vibration, new look for List, Plan and setup |

**This document fully designs part 1.** Parts 2 and 3 are outlined at the end and each gets its own design before it is built.

---

# Part 1: the forest and rewards

## Home

```
┌──────────────────────────────┐
│ (3) Forest Friend ▓▓▓░░    ⚙ │
│ Good morning, Ana            │
│            ┌───────────────┐ │
│   ♣        │ Payday in 9   │ │
│  ♣●♣       │ days.         │ │
│   ║   DIGGY└───────────────┘ │
│ Laptop            ♣ Trip     │
│┌────────────────────────────┐│
││ Safe to spend until payday ││
││ ₱4,500                     ││
│└────────────────────────────┘│
│ Did your salary arrive?      │
│ Today's quests          +0/50│
│  ○ Record today's spending   │
│  ○ Water your Laptop tree    │
│  ○ Get ready for Internet    │
│ In, Out, next bill, goal...  │
├──────────────────────────────┤
│ Home   List   (+)  Goals Plan│
└──────────────────────────────┘
```

- The scene replaces today's greeting header. Everything below it stays in today's order, with the quests card added after the payday question.
- The page keeps the name **Home**, because the money is there too **(my call)**.
- Safe to spend must be visible without scrolling on a 360 × 640 screen, so the scene is shorter on short screens.
- The greeting stays the page's main heading. Text in the scene sits on a solid plate, never directly on the drawing.
- Tapping a tree opens Goals at that goal. Tapping Diggy still plays a trick, and also moves on to his next line. Tapping the level plate opens **Your forest**.
- In the dark theme the scene is the same clearing at dusk. Real time of day comes in part 2.

## Goal trees

Each active or paused goal is a tree. The scene shows up to three: highest priority first, then oldest. If there are more, a small sign says "and 2 more" and opens Goals.

**A goal with a target** grows by how much of the target is saved:

| Saved | Tree |
|---|---|
| under 10% | sprout |
| 10% | small tree |
| 25% | young tree, 1 fruit |
| 50% | bigger tree, 2 fruits |
| 75% | tall tree, 3 fruits |
| 100% | full tree, golden fruit |

**A goal without a target** (such as "My savings") grows by the number of different days money was added: 1 day sprout, 3 small, 7 young, 14 bigger, 30 full. It has leaves and flowers but no fruit, because no percentage is reached **(my call)**.

- **Trees never shrink.** A tree shows the largest size its goal has reached, worked out from its history. Moving or using the money does not cut it down.
- Undoing or deleting an "added" record, or changing the target, does recalculate the size, because that corrects a fact.
- The money figures always show the true current amount, even when the tree is larger.
- **Completed goals** join the grove, a row of small full trees at the back of the scene. They stay there after being archived, with or without a target. A goal archived before this update stays only if it reached its target, because the app did not record more than that. The scene draws up to five; Your forest lists them all.
- With no goals, the clearing has a patch of soil with the sign "Plant your first tree", which opens the new goal form.
- Each goal card on the Goals page shows the same tree beside its name. Adding money there makes the tree grow on the spot. The progress bar and percentage stay.

## Lanterns

One lantern hangs in the scene for each bill **due date** this calendar month, so a weekly bill has several. It lights when that due date is paid. The scene shows up to six, unpaid ones first by date, then the most recently paid **(my call)**. An unlit lantern looks neutral: no red and no warning. A skipped due date has no lantern.

## Points

Points reward the habit, never the amount. ₱20 and ₱2,000 earn the same.

| Once a day, for | Points |
|---|---|
| Recording spending, income or a refund, or saying "I spent nothing today" | 10 |
| Adding to any goal, if more went in than came out that day | 20 |
| Paying a bill from the Plan page | 15 |
| Answering a payday question with Yes or Didn't happen | 10 |
| Checking the balance ("Correct my balance") | 10 |
| Creating a goal, bill or budget | 10 |
| Exporting a backup | 10 |

- At most **50 points a day**.
- **One action earns from one row only**, the most specific. Paying a bill earns 15, not 15 + 10. A payday "Yes" earns 10, not 10 + 10. **(my call)**
- **Setup earns nothing**, so a new user starts at level 1 with 0 points and is not met by a level-up screen. The app saves when setup finished. For existing users, records made within a minute of their first saved settings count as setup. **(my call)**
- Points count on the day the action was done on this device, not the date typed in the form. Backdating earns nothing extra.
- A purchase made with goal money counts only as recording spending. The money leaving the goal does not cancel that day's "added to a goal" **(my call)**.
- **Today's points are worked out from today's records**, so Undo and deletes take them back by themselves. When a day is over its total is fixed. Correcting an old record later never lowers a level.
- **Existing users start with a grown forest.** Past days are worked out once from the records they already have.
- When an action earns points, its message says so: "Saved. +10". When it earns none, the message is unchanged and nothing mentions the limit.

## Levels

Reaching level *n* needs 25 × n × (n − 1) points in total: level 2 at 50, 3 at 150, 4 at 300, 5 at 500, 10 at 2,250. At about 30 points a day that is level 5 in two to three weeks and level 10 in two to three months. There is no last level.

| From level | Name |
|---|---|
| 1 | New Sprout |
| 3 | Forest Friend |
| 6 | Path Finder |
| 10 | Tree Keeper |
| 15 | Canopy Guide |
| 20 | Forest Guardian |

Levels 2 to 9 each add one lasting thing to the clearing, in this order: flowers, mushrooms, butterflies, a stone path, a pond, fireflies, a wooden bench, a treehouse. Choosing decorations comes in part 2.

**Your forest** is a panel that shows the level, points to the next level, what the next level adds, the grove, and the table of how points are earned.

## Daily quests

Up to three quests a day, chosen when the app is first opened that day and kept until midnight.

The first is always **"Record today's spending"**, with a second button, **"I spent nothing today"**. It is done by that button, or by recording any expense or refund that day, whatever date is typed. Income, bill payments and payday answers do not complete it **(my call)**. The others are the first two that apply:

1. A payday is waiting: "Tell Diggy if your pay arrived". "Not yet" also completes it, for no points, so late pay never blocks the day **(my call)**
2. A bill is overdue or due within 3 days: "Get ready for Internet", done when it is paid or skipped
3. No balance entered yet: "Add how much you have now"
4. No goals: "Plant your first tree"
5. An active goal that is below its target or has no target, and Safe to spend is above zero: "Water your Laptop tree" (highest priority goal, then oldest). Adding to any goal completes it
6. A backup is due: "Make a backup"
7. The last balance check was over 14 days ago: "Check that your balance is right"
8. No budget: "Set a budget"

- If fewer apply, fewer are shown. There are no filler quests.
- Tapping a quest opens the form that completes it. Quests complete by themselves when the action happens anywhere in the app.
- Points come from the actions in the table above. Quests only suggest them, so nothing is counted twice. Skipping a bill completes its quest but earns no points.
- When all are done, the card says "All done for today" and Diggy celebrates. Unfinished quests disappear at midnight without a word.
- There is no streak in part 1.

## Diggy's speech

A small bubble with one short line, always a fact from the person's own records. The first that applies is shown, and tapping Diggy moves to the next one, up to three.

1. A payday is waiting and "Not yet" was not chosen today: "Did your pay arrive?"
2. Safe to spend is below zero: "We're ₱800 short until Jan 15. Let's look at the bills."
3. A bill is overdue: "Internet was due Jan 10."
4. A bill is due within 3 days: "Internet is due Friday. ₱4,500."
5. A budget is near or over its limit: "₱200 left for Food this month."
6. All quests are done: "All done for today. See you tomorrow!"
7. A goal is close to its next fruit, within 5% of the target: "₱500 more and your Laptop tree gets a fruit."
8. No balance yet: "Tell me how much you have and I can help."
9. Otherwise: "9 days to payday. About ₱500 a day." Without a fixed payday: "About ₱500 a day for the next 30 days."

He never comments on how much someone earns, what they bought, or days they were away.

## Celebrations

- **Points:** a small "+10" rises from Diggy.
- **New fruit:** the tree grows and Diggy cheers. The message says "Your Laptop tree has 2 fruits."
- **Level up, or a goal reaching 100%:** a full-screen moment with the forest, Diggy celebrating and one button, "Keep growing". It appears after the form has closed, once per level or goal, and never covers unsaved input. If both happen together, they share one screen.
- **First open after this update:** one screen says "Your forest has grown from what you've already done", with their level and trees. It replaces any level-up screens for past levels.
- New users do not see that screen. Finishing setup shows the forest with their first tree if they entered savings.

## Data and backups

- A new `days` table keeps one row per day: date, points once the day is over, the chosen quests, and whether "I spent nothing today" was tapped. Settings also keeps when setup finished and which level and goals were celebrated. A goal keeps a mark once it has been completed.
- Everything else (trees, lanterns, today's points, level) is worked out from existing records. No amount, date or balance changes.
- Backups include the new data. **Backups made before this update still restore**, and their past days are worked out again. Older versions of the app refuse the newer file with today's message, "This backup is from a newer version".
- Erasing everything also clears the forest.
- If the device's clock was wrong and days in the future exist, they are ignored until that date.

## Movement, access and speed

- Every scene detail has a text version. A tree is a link named "Laptop tree, 30 percent, ₱3,000 of ₱10,000". Diggy's bubble is real text and is announced when it changes because of a tap, not on its own.
- Touch areas are at least 44 px, and text contrast meets WCAG AA in both themes. At 200% text size the scene grows instead of hiding text.
- Leaves sway gently. With reduced motion, or Diggy set to "Still", the forest does not move and changes appear at once.
- Home must stay smooth on a cheap Android phone: only position, size and fading are animated, movement stops when the scene is off screen, and the download grows by no more than 25 KB compressed.
- Works offline, like the rest of the app.

## Checks before release

- Automated tests for each points rule, actions that match two rows, setup earning nothing, late pay, weekly bills, the daily limit, undo, day end, the first-update calculation, tree sizes including money moved out, quest choice, speech order, and old and new backups.
- Browser tests on phone sizes for: earning points, completing quests, a level up, planting a tree, and Safe to spend visible on 360 × 640.
- The existing suite still passes, including accessibility in both themes.
- The owner approves drawings of the tree stages and the scene before they are wired into the app.
- The owner tries it on a real phone.

## Left to the builder

File structure, exact drawing, small motion details, exact wording within the rules above, and layout within the sketch.

---

# Parts 2 and 3, in outline

**Part 2: reasons to come back**

- Badges for firsts and habits, never for amounts.
- Levels let people choose a decoration or an outfit for Diggy.
- A weekly chest for using the app on any 4 days of the week. Missing days resets nothing.
- The forest follows the real time of day, with occasional rain and rare visitors.

**Part 3: small details everywhere**

- An icon and color for each category, and a large number pad for amounts.
- Coins fly to where the money went, and numbers count up when they change. The true figure is always available to screen readers at once.
- Buttons that feel pressable. Optional sound and vibration, with sound off at first.
- A game-style look for List, Plan and setup.
