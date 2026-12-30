# New forest look: design

Date: 2026-12-31. Status: waiting for the owner's approval. The drawings were approved on 2026-12-31.

Builds on `2026-12-30-owl-release-1-design.md` and `2026-12-30-living-forest-design.md`. Where they differ, this one wins. Items marked **(my call)** were not decided by the owner.

Approved drawings: [times of day and appearance](2026-12-31-forest-look/times.png), [phone screens](2026-12-31-forest-look/screens.png), [web](2026-12-31-forest-look/web.png). They set the style and layout. Where a drawing and this text differ, the text wins.

## Intent

The owner wants Owllet to look as impressive as a reference design they shared, with Diggy as the star, and to feel like a game. They tried the reference's dark ink style and dropped it: the forest theme stays, and Diggy is what gets emphasized.

### Goals

- Diggy is the first thing people see on Home, the Forest page, the first screen and the landing page.
- The forest changes with the real time of day.
- People can see what they spent and saved on each day.
- The forest Home, a Forest page and an adventure map live in one app.
- Owllet looks made for a computer when opened on one.
- A new visitor understands Owllet from one simple page and is invited to install it.

### Not goals

- Putting the app online. That still needs the owner's explicit yes.
- Copying artwork or characters from the reference.
- Ink drips, plum colors or a shadow owl.
- Rain, visitors, outfits, badges and sound. They stay in the later parts.
- Showing future bills or paydays on the calendar.

### What would make it a failure

- A money figure becomes harder to find or read, or is wrong.
- Someone on an iPhone installs the app and believes their records are gone.
- Fireflies or a large Diggy make Home slow on a cheap phone.

## Approaches

1. **Forest look with a large Diggy (chosen by the owner).** Keeps the brand and everything already drawn.
2. **Ink style in dark plum.** Closest to the reference. Drawn, then dropped by the owner.
3. **Ink shapes in green.** Offered and not chosen.

For the three earlier ideas, the owner chose to have all of them: Home is the forest, and the Forest tab holds the forest page and the map.

## Releases

Each is tested, then tried by the owner on a real phone, before it is released **(my call)**. A phone needs a secure web address for this, so each trial uses a temporary one, opened only after the owner says yes that time and closed afterwards. Records entered there stay with that address, so the trial starts empty or from a backup.

| Version | Holds |
|---|---|
| 1.1.0 | New look, time of day, appearance, new menu, first screen and setup in the new look, Home with quests and celebrations, Forest page, calendar |
| 1.2.0 | Adventure map, website view |
| 1.3.0 | Landing page, install pop-up, new brand kit |

Rewards to come back for, and the small details, move to 1.4.0 and 1.5.0.

---

# Release 1.1.0

## Look

- The brand colors stay: greens, cream, gold. Crimson belongs to Diggy. Gold is for the Add button, today and rewards. Green text and marks mean "saved".
- Rounded solid cards, no borders or drips. Text never sits directly on a drawing.
- Diggy keeps his current artwork, faces and reactions. Only his size and place change.
- Every page has exactly one Diggy, apart from the small one in a message or form.
- Home and Forest show him large. Calendar, List, Plan and Settings have a short forest band at the top with Diggy peeking over its edge. The page title stays the main heading, on a plate or hidden visually where the tabs already say it.

## Time of day

| Time on the device | Forest |
|---|---|
| Morning, 5:00 to 11:59 | fresh green, soft sun |
| Afternoon, 12:00 to 17:59 | warm and golden |
| Evening, 18:00 to 4:59 | night blue, large moon, fireflies |

- The greeting uses the same hours, so 2 am says "Good evening".
- If the time changes while the app is open, or it comes back from the background, the colors change without a reload and without touching an open form.

## Appearance

Settings offers four choices, each with a small picture:

| Choice | Cards and pages | Forest |
|---|---|---|
| Time of day | light in the morning and afternoon, dark in the evening | follows the clock |
| Light | always light | morning until noon, then afternoon for the rest of the day and night |
| Dark | always dark | always evening, with fireflies |
| Same as device | follows the device's own setting | as Light or Dark above |

- **Time of day** is the choice for people who set up Owllet from this version on, and for the first screen and landing page. Current users keep what they have, including those who never changed it (Same as device).
- Backups already keep this choice. An older app that reads "Time of day" shows light.

## Fireflies

- They appear whenever the forest is in the evening: up to 14 in the forest, drifting slowly and glowing **(my call)**. In dark, up to 6 dimmer ones also drift at the edges of the page behind the cards **(my call)**.
- They are always behind text, cards and buttons, and never take taps.
- With reduced motion, or Diggy set to "Still", they glow in place without moving. They stop when off screen.
- Fireflies were the level 7 reward. Everyone now sees them in the evening, so **level 7 adds a family of ducks to the pond** instead **(my call)**.

## Menu

Home, Money, Add, Forest, Plan. On a computer, the side menu also has Settings.

| Tab | Inside | Address |
|---|---|---|
| Home | the forest | `/` |
| Money | **Calendar**, List | `/calendar`, `/transactions` |
| Forest | **Forest**, Map (from 1.2.0) | `/forest`, `/forest/map` |
| Plan | **Goals**, Budget, Bills | `/goals`, `/plan`, `/plan?tab=bills` |

- The bold one opens first. Today's addresses keep working, including links with filters.
- Until 1.2.0 the Forest tab has no switch, because there is nothing to switch to.

## Home on a phone

In order: forest, Safe to spend, payday question, today's quests, overview, backup reminder, recent records.

- Diggy stands in the center, about 170 px wide on a 360 px screen. His speech bubble is above him.
- One tree stands on each side: the first two goals by priority, then age. With more, a sign says "and 2 more" and opens Forest. With one goal it stands on the left. With none, the soil sign "Plant your first tree" stays.
- The date stays under the greeting.
- Lanterns and the grove move to the Forest page, to give Diggy room **(my call)**. What each level adds is drawn in both places, where it does not touch Diggy, a tree or text.
- Safe to spend is still visible without scrolling at 360 × 640.
- The level plate opens Forest.

- The install pop-up of 1.3.0 will sit above the menu, so at 360 × 640 the Safe to spend figure must also fit above the 72 px it takes. The forest is shortened if needed, never the figure.

## First screen and setup

Everyone who has not set up Owllet sees "Hoot! I'm Diggy" first, with "Let's start" and "I have a backup file". Setup keeps its four steps and one size for all of them, with the new colors and a larger Diggy. From 1.3.0, website visitors see the landing page in place of this first screen.

## Quests, messages and celebrations

These follow the living forest design unchanged: the quests card, "+10" in messages, the level-up screen, and the first look after updating. The "Your forest" panel is replaced by the Forest page.

## Forest page

From top to bottom:

1. The forest with a large happy Diggy, up to four trees, and this month's lanterns. More trees than that are in the list below.
2. Level name, level and points to the next level, and what the next level adds.
3. Three counts: trees (growing and finished), fruits on them, and lanterns lit this month.
4. **Growing now:** every active or paused goal with its tree, name and percentage. A goal without a target shows its saved amount. Each opens that goal.
5. **Finished:** the grove, listing every completed goal by name. Hidden when empty.
6. **How to earn points:** the table, and the limit of 50 a day.

## Calendar

A month, starting on Monday like the weekly budget **(my call)**. It opens on the current month with today chosen.

**Each day shows**

- **Spent:** expenses minus refunds dated that day. If refunds are larger, it says "50 back".
- **Saved:** money added to goals minus money moved back that day, in green with a plus and a green circle. Shown only when above zero. Buying something with goal money is spending; it does not reduce what was saved that day.
- A day with nothing is only its number. It is never marked as good or bad.

Days show whole amounts without the currency sign. From 100,000 they are shortened, such as "120K", and an amount below 1 shows "<1". The exact figures are in the day panel and the text for screen readers.

**Above the month:** its total spent and saved, by the same rules. The spent total equals "Out this month" on Home. If more was moved back than added, the saved total reads "Moved back ₱200".

**Below the month:** the chosen day, its two totals, and all its records, including income and balance checks. Tapping a record opens it. "Add for this day" opens the Add form with that date; it is not offered for days to come. An empty day says "Nothing recorded".

- Arrows move by month, and "Today" returns. The next arrow stops at the current month, unless there are later records.
- Records count on their own date, not the day they were typed.
- Each day is a button of at least 44 px high, read as "January 12, spent ₱250, saved ₱300". Arrow keys move between days.

---

# Release 1.2.0

## Adventure map

Diggy walks a path from Start to the goal's tree, one goal at a time.

- Chips at the top choose the goal among active and paused ones. It opens on the first by priority, then age. With none, it offers "Plant your first tree".
- **Goals with a target:** stops at 25, 50 and 75%, then the full tree at 100%. Diggy stands at the true current percentage, never past the tree.
- **Goals without a target:** stops at 3, 7 and 14 different days of adding money, then the tree at 30.
- If money is moved out, Diggy stands further back, but stops already reached stay gold. Nothing is said about it.
- His bubble gives the amount to the next stop: "₱2,500 to the next stop." A paused goal says "Paused".
- The bar at the bottom shows the goal, saved and target, with "Add". Adding money makes Diggy walk to the new place, or appear there at once with reduced motion or "Still".
- The whole map has a text version: "Laptop, 50 percent, 2 of 4 stops reached".

## Website view

From 1,024 px wide, the side menu stays and pages use the full width, up to 1,280 px of content **(my call)**. Narrower screens keep the phone order.

- **Home:** the forest beside Safe to spend; below them this month's calendar beside the payday question and quests; then overview beside recent records. The forest shows up to three trees. Choosing a day opens it on the Money page.
- **Calendar:** month on the left, chosen day on the right.
- **Forest:** scene on the left, level and lists on the right. The map uses the full width.
- **Goals, Budget, Bills:** cards in two columns.
- **List, Settings:** one column of comfortable reading width.
- Reading order and keyboard order follow what is seen.

---

# Release 1.3.0

## Landing page

- Shown at `/` when someone opens the website and has no records on that device. Anyone with records goes straight to Home, as today.
- One simple page: name, "Know what's safe to spend.", one sentence, "Start with Diggy", and the large Diggy in the forest. Below it, two short sections the top links jump to:
  - **How it works:** tell Diggy what you have, record what you spend, watch your forest grow.
  - **Privacy:** records stay on this device, no account, no ads. Clearing the browser's data deletes them, so make backups.
- It follows the time of day. "Start with Diggy" opens setup at its first step. "I have a backup file" is offered too.
- "Open Owllet" in the drawing is left out, because people with records never see this page and it would do the same as "Start with Diggy" **(my call)**.
- **The installed app skips it** and keeps the "Hoot! I'm Diggy" screen from 1.1.0.

## Install pop-up

At the bottom of the screen: Diggy, "Keep Owllet on your phone" (or "computer"), one line, a main button, "I already have it" and a close button. On the landing page it looks as drawn. **Inside the app on a phone it is one row, at most 72 px high, above the menu**, so it never hides Safe to spend at 360 × 640 **(my call)**. At larger text sizes it may grow, and the page can be scrolled clear of it.

- **It appears at once, at the first open of every visit.** A visit starts when the website is opened in a new tab, or when someone returns to it after 12 hours or more away **(my call)**. Closing it hides it for that visit. Moving between pages does not bring it back.
- **"I already have it"** hides it for good in that browser, because a website cannot reliably tell that its app is installed. Installing through the button does the same **(my call)**.
- Never shown in the installed app, during setup, or over an open form. It waits until those are done. The page leaves room below its last button.
- It does not take focus. It can be reached and closed by keyboard.

| Where | Main button |
|---|---|
| Chrome, Edge, Samsung Internet | "Install app" opens the browser's own question. Until the browser allows that, which can take a while on a first visit, the button is "Show me how" and explains the browser menu. It changes by itself when ready |
| iPhone and iPad | "Show me how" opens the Share steps, because no install button is possible there |
| Other phone browsers | "Show me how" explains the browser menu |
| Other computer browsers | no pop-up |

**iPhone and iPad keep the installed app's records separate from Safari's.** So for someone there who already has records in Safari, the steps are:

1. Export a backup.
2. Add Owllet to the Home Screen with Share.
3. Open the new app and choose "I have a backup file".

They begin with a warning: "Already use Owllet from your Home Screen? Don't restore this backup there. It would replace what you have." Someone without records sees only the Share steps. Setup keeps its own install advice, unless they just opened these steps.

## Brand kit

A new PDF in `docs/brandkit/`, made from a page in the same folder so it can be updated. It uses the name Owllet and only our own artwork, because the repository is public. It holds: promise and personality, Diggy's poses and rules, the three times of day, colors with contrast results, type, buttons and cards, the forest's pieces, voice, and app and landing examples. The original PDF in the owner's Downloads is not changed.

---

# For all three

## Data

- No amount, date or balance changes. The calendar and map are worked out from existing records.
- The only new thing saved with a person's records is the "Time of day" value of the existing appearance setting. The pop-up keeps two small marks in the browser, outside the records and backups: closed for this visit, and "I already have it".
- Backups keep their current format, and older ones still restore.

## Access and speed

- WCAG AA contrast in light, dark and all three times of day. Touch areas at least 44 px. Usable at 200% text, where scenes grow.
- Only position, size and fading are animated. Nothing moves off screen.
- The whole compressed download stays under 205 KB, from 163 KB before the forest and 171 KB today **(my call)**.
- Works offline.

## Checks before each release

- Automated tests for: hours at each edge (4:59, 5:00, 12:00, 18:00), each appearance choice at each time, current users keeping their choice, calendar totals with refunds, goal purchases and money moved back, months of 28 to 31 days, large and tiny amounts, map places with and without a target, who sees the landing page and pop-up, and when a new visit starts.
- Browser tests at 320, 360, 390, 768, 1,024 and 1,440 px, and accessibility checks in every appearance.
- Home with 14 fireflies stays smooth with the processor slowed four times.
- The existing suite passes, and a fresh reviewer checks the whole change.
- The owner tries it on a real phone, including installing on an iPhone if they have one.

## Left to the builder

File structure, exact colors within the approved drawings, small motion details, spacing, and exact wording within the rules above.
