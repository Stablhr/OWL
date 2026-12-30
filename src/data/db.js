import Dexie from 'dexie'

export const db = new Dexie('owl')

db.version(1).stores({
  transactions: 'id, date, type, checkId, goalId, billId, pairId',
  goals: 'id',
  bills: 'id',
  budgets: 'id',
  paydays: 'id',
  settings: 'id',
})
