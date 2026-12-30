import { db } from './db.js'
import { OwlError } from './errors.js'

const DEFAULTS = {
  id: 'app',
  nickname: '',
  currency: 'PHP',
  paySchedules: [],
  usualPay: null,
  theme: 'system',
  diggyMoves: true,
  budgetPeriod: 'monthly',
  noticeAt: 80,
  paydaySnoozedOn: null,
  lastChangeAt: null,
  lastExportAt: null,
  backupSnoozedUntil: null,
  firstUsedOn: null,
  onboarded: false,
  setupDoneAt: null,
  forestIntroSeen: false,
  celebratedLevel: 1,
  celebratedGoals: [],
}

export const getSettings = async () => ({ ...DEFAULTS, ...(await db.settings.get('app')) })

const hasAmounts = async ({ usualPay }) =>
  Boolean(
    usualPay || (await db.transactions.count()) || (await db.bills.count()) || (await db.budgets.count()) ||
      (await db.goals.filter((goal) => goal.target !== null).count()),
  )

export const saveSettings = (changes) =>
  db.transaction('rw', db.tables, async () => {
    const current = await getSettings()
    const next = { ...current, ...changes, updatedAt: Date.now() }
    if (next.currency !== current.currency && (await hasAmounts(current))) throw new OwlError('currency_locked')
    next.createdAt ??= next.updatedAt
    await db.settings.put(next)
  })

// Runs one user action: all of it is saved, or none of it.
export const act = (work) =>
  db.transaction('rw', db.tables, async () => {
    // Always larger than the one before, so it also identifies the latest change.
    const stamp = Math.max(Date.now(), ((await getSettings()).lastChangeAt ?? 0) + 1)
    const result = await work(stamp)
    await saveSettings({ lastChangeAt: stamp })
    return result
  })
