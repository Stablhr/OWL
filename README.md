# Owllet

A savings and budgeting app that works offline and keeps every record on the person's own device. Its main number is **safe to spend**: cash, minus money set aside for goals, minus unpaid bills due before the next payday.

## What it does

- **Home is a forest.** Each goal is a tree that grows as money is set aside. Diggy the owl says what needs attention.
- **It follows the day.** Morning, afternoon, or evening with fireflies. People can also choose light, dark or the same as their device.
- **Money:** a calendar of what was spent and saved each day, and a list to search and filter.
- **Plan:** goals, budgets and bills.
- **Daily quests and levels.** Points come from keeping records, never from the size of an amount.

## Run it

Needs Node.js 22.22 or newer in the 22 line, 24, or 26 and up.

```
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests for the money rules and saved records |
| `npm run e2e` | Builds the app, then tests it as an Android phone and an iPhone. Run `npx playwright install chromium webkit` once first |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run preview` | Serves `dist/`, including offline use |

## Publish it

Upload `dist/` to any static host with HTTPS, and send unknown paths to `index.html`. Pick the permanent address before inviting people: records belong to the address, so moving to a new one means each person must export and restore a backup.

## Backups

Records are only in the browser on that device. Clearing site data or losing the phone loses them. **Settings > Backup** exports one JSON file, which is not encrypted. Restoring checks the whole file first, then replaces everything, or changes nothing if the file is damaged.

## Where things are

- `src/money/`: calculations only. Amounts are whole centavos (or the currency's smallest unit) and dates are local `YYYY-MM-DD` text.
- `src/data/`: every write to the database.
- `src/forest/`: points, levels, quests, trees and the forest drawing. Points are worked out from the records; only finished days and the chosen quests are stored.
- `src/pages/`, `src/forms/`, `src/ui/`, `src/owl/`, `src/pwa/`: the screens, the owl, installing and updates.
- `docs/superpowers/`: the design and the build plan.
