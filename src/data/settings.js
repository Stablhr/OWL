import { db } from './db.js'
import { OwlError } from './errors.js'

const DEFAULTS = {
  id: 'app',
  nickname: '',
  owlName: '',
  currency: 'PHP',
  paySchedules: [],
  usualPay: null,
  theme: 'system',
  budgetPeriod: 'monthly',
  noticeAt: 80,
  paydaySnoozedOn: null,
  lastChangeAt: null,
  lastExportAt: null,
  backupSnoozedUntil: null,
  firstUsedOn: null,
  onboarded: false,
}

export const getSettings = async () => ({ ...DEFAULTS, ...(await db.settings.get('app')) })

export const saveSettings = (changes) =>
  db.transaction('rw', db.settings, db.transactions, async () => {
    const current = await getSettings()
    const next = { ...current, ...changes, updatedAt: Date.now() }
    if (next.currency !== current.currency && (await db.transactions.count())) throw new OwlError('currency_locked')
    next.createdAt ??= next.updatedAt
    await db.settings.put(next)
  })

// Runs one user action: all of it is saved, or none of it.
export const act = (work) =>
  db.transaction('rw', db.tables, async () => {
    const result = await work()
    await saveSettings({ lastChangeAt: Date.now() })
    return result
  })
