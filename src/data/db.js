import Dexie from 'dexie'

// Still 'owl', the app's first name: a new name here would open an empty database.
export const db = new Dexie('owl')

db.version(1).stores({
  transactions: 'id, date, type, checkId, goalId, billId, pairId',
  goals: 'id',
  bills: 'id',
  budgets: 'id',
  paydays: 'id',
  settings: 'id',
})

// The forest: what each day was worth, and its quests.
db.version(2).stores({ days: 'id' })
