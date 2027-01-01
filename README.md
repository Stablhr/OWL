<p align="center">
  <img src="docs/assets/banner.png" alt="Owllet: a savings and budget app where a small forest grows as you save" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/Stablhr/Owllet/releases/latest"><b>Latest release</b></a> ·
  <a href="#-features">Features</a> ·
  <a href="#-run-it-locally">Run it locally</a> ·
  <a href="#-constraints">Constraints</a>
</p>

<p align="center">
  <img alt="Latest release" src="https://img.shields.io/github/v/release/Stablhr/Owllet?color=b52e4c&label=release" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-244e35?logo=react&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-244e35?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-244e35?logo=tailwindcss&logoColor=white" />
  <img alt="Works offline" src="https://img.shields.io/badge/PWA-works_offline-244e35?logo=pwa&logoColor=white" />
</p>

---

## 🦉 What it's about

Owllet answers one question: **how much can I spend before my next payday?** It takes your cash, subtracts money set aside for goals and unpaid bills due before payday, and shows what is left as **safe to spend**.

Saving is easier to keep up when you can see it, so Home is a forest. Each goal is a tree that grows as you set money aside, and Diggy the owl tells you what needs attention.

There is no account and no server. Your records stay in the browser on your own device.

## ✨ Features

**Everyday money**
- **Safe to spend** shows the amount left until payday, how much that is per day, and how it was calculated.
- **Calendar** shows what you spent and saved each day. You can add a record to any past day.
- **List** lets you search and filter every record.

**Planning**
- **Goals** suggest how much to set aside each day, week or month to finish on time.
- **Budgets** set a spending limit for a category.
- **Bills** repeat on their own schedule, and count against safe to spend until they are paid.

**The forest**
- **It follows your day:** morning, afternoon, or evening with fireflies. You can also choose light, dark or the same as your device.
- **The adventure map** shows Diggy on the path to each goal's tree. He walks further when you add money, and says how much is left to the next stop.
- **Daily quests, points and levels** reward keeping records. The size of an amount never matters.
- **Trees never shrink** when you use the money you saved.

**Across the app**
- **Works offline** and can be installed on a phone's home screen.
- **On a computer,** Home shows the forest, this month's calendar and today's quests side by side.
- **Backups** export everything to one file. Restoring checks the whole file before changing anything.
- **17 currencies**, including PHP, USD, EUR and JPY.

| Morning | Evening | Calendar | Forest | Map |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/assets/screenshot-home-morning.jpg" alt="Home in the morning: Diggy in a sunny forest above the safe to spend amount" width="200" /> | <img src="docs/assets/screenshot-home-evening.jpg" alt="Home in the evening: the same forest in the dark with fireflies" width="200" /> | <img src="docs/assets/screenshot-calendar.jpg" alt="Calendar showing money spent and saved on each day of January" width="200" /> | <img src="docs/assets/screenshot-forest.jpg" alt="Forest page with the level, the number of trees and the goals growing now" width="200" /> | <img src="docs/assets/screenshot-map.jpg" alt="Adventure map: Diggy halfway along the path to the Laptop tree" width="200" /> |

<p align="center">
  <img src="docs/assets/screenshot-website.jpg" alt="Home on a computer in the evening: the forest, safe to spend, the calendar and today's quests" width="100%" />
</p>

<p align="center"><sub>The names and amounts in these pictures are examples.</sub></p>

## 🧰 Skills and technologies

| Area | What is used, and why |
|---|---|
| Screens | React 19 and React Router 8 |
| Styling | Tailwind CSS 4, with colors as CSS variables so each time of day can change them |
| Movement | The browser's own animations, for Diggy, his walk and the celebrations. They respect the device's reduced motion setting |
| Saved records | Dexie on IndexedDB, the browser's own database |
| Offline and install | vite-plugin-pwa |
| Testing | Vitest for the money rules, Playwright as an Android phone and an iPhone, axe for accessibility |
| Build | Vite 8 |

## 🚧 Constraints

**On purpose**
- **One device only.** Records do not sync, because nothing is sent to a server.
- **Up to 50 points a day,** and each kind of action counts once, so repeating it does not earn more.
- **Whole centavos.** Amounts are stored in the currency's smallest unit, so totals never drift from rounding.

**Know before you use it**
- **Clearing site data or losing the phone loses the records.** Export a backup regularly.
- **Backup files are not encrypted.** Keep them somewhere private.
- **Flying west across time zones** can lose the points earned on the repeated date. Money records are not affected.

## 🚀 Run it locally

You need [Node.js](https://nodejs.org/) 22.22 or newer in the 22 line, 24, or 26 and up.

```bash
git clone https://github.com/Stablhr/Owllet.git
cd Owllet
npm install
npm run dev
```

Then open the address it prints. No settings file or keys are needed.

| Command | What it does |
|---|---|
| `npm test` | Tests the money rules and saved records |
| `npm run e2e` | Builds the app, then tests it as an Android phone and an iPhone. Run `npx playwright install chromium webkit` once first |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/`, including offline use |

If `vite` is not recognized, run `npm install` first.

## 📌 Important info

**Where things are**

```
src/
├── money/    calculations only; dates are local YYYY-MM-DD text
├── data/     every write to the database
├── forest/   points, levels, quests, trees and the forest drawing
├── owl/      Diggy and his moves
├── pages/    the screens
├── forms/    adding and editing records
├── ui/       shared parts
└── pwa/      installing and updates
tests/        unit tests, and phone tests in e2e/
docs/         designs, build plans and README pictures
```

**Publishing.** Upload `dist/` to any static host with HTTPS, and send unknown paths to `index.html`. Choose the permanent address before inviting people: records belong to the address, so moving means each person must export and restore a backup.

**Branches.** Work happens on `development` and is merged into `production` for each release. Commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

## 📄 License

No license has been chosen yet, so all rights are reserved. Fredoka and Manrope are used under the SIL Open Font License.
