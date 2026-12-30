import { tx as row } from '../tx.js'

export const DAY = '2027-01-10'
export const at = (day, hour = 10) => new Date(2027, Number(day.slice(5, 7)) - 1, Number(day.slice(8)), hour).getTime()
export const made = (day = DAY) => ({ date: day, createdAt: at(day), updatedAt: at(day) })
export const tx = (type, amount, extra = {}) => row(type, amount, { ...made(), ...extra })
export const goal = (extra = {}) => ({
  id: 'g', name: 'Laptop', target: 10000, targetDate: null, priority: 'normal', category: 'gadget', status: 'active', ...made('2027-01-01'), ...extra,
})
export const bill = (extra = {}) => ({
  id: 'b', name: 'Internet', amount: 450000, category: 'bills', skipped: [], stoppedOn: null, ...made('2027-01-01'),
  schedules: [{ kind: 'monthly', anchor: '2027-01-12', days: [12], until: null }], ...extra,
})
export const day = (id, extra = {}) => ({ id, points: null, quests: null, nothingSpent: false, ...extra })
export const data = ({ settings, ...tables } = {}) => ({
  transactions: [], goals: [], bills: [], budgets: [], paydays: [], days: [], ...tables,
  settings: {
    currency: 'PHP', paySchedules: [], paydaySnoozedOn: null, budgetPeriod: 'monthly', noticeAt: 80, lastChangeAt: null, lastExportAt: null,
    backupSnoozedUntil: null, firstUsedOn: '2027-01-01', createdAt: 1, setupDoneAt: 1, ...settings,
  },
})
