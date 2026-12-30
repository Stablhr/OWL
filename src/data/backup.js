import { DAILY_LIMIT } from '../forest/points.js'
import { minorUnits } from '../money/amount.js'
import { daysBetween, isDate, localDate } from '../money/dates.js'
import { goalBalance } from '../money/ledger.js'
import { db } from './db.js'
import { getSettings, saveSettings } from './settings.js'

const FORMAT_VERSION = 2
const APP_ID = 'owl' // the app's first name, kept so older backups still open
const NUDGE_DAYS = 14

export async function createBackup() {
  const tables = await db.transaction('r', db.tables, async () =>
    Object.fromEntries(await Promise.all(db.tables.map(async (table) => [table.name, await table.toArray()]))),
  )
  // The file counts as an export, so restoring it does not ask for a new backup at once.
  const exportedAt = Date.now()
  tables.settings = [{ ...(await getSettings()), lastExportAt: exportedAt }]
  return {
    filename: `owllet-backup-${localDate()}.json`,
    text: JSON.stringify({ app: APP_ID, formatVersion: FORMAT_VERSION, exportedAt, tables }, null, 1),
  }
}

export const markExported = () => saveSettings({ lastExportAt: Date.now() })

const isText = (s) => typeof s === 'string'
const isAmount = (n, min = 1) => Number.isSafeInteger(n) && n >= min
const orNull = (test) => (value) => value === null || test(value)
// Added after the first release, so older files do not have it.
const orMissing = (test) => (value) => value === undefined || test(value)
const isYesNo = (value) => typeof value === 'boolean'

const TYPES = ['balance_check', 'income', 'expense', 'refund', 'goal_in', 'goal_out']
const QUESTS = ['record', 'payday', 'bill', 'start', 'plant', 'water', 'backup', 'check', 'budget']
const DATED = ['once', 'weekly', 'biweekly', 'yearly']
const MONTHLY = ['monthly', 'twice_monthly']

const isTime = (n) => isAmount(n) && !Number.isNaN(new Date(n).getTime())

const isSchedule = (s) =>
  s.kind === 'irregular' ||
  (isDate(s.anchor) &&
    orNull(isDate)(s.until) &&
    (DATED.includes(s.kind) ||
      (MONTHLY.includes(s.kind) && s.days.length > 0 && s.days.every((d) => Number.isInteger(d) && d >= 1 && d <= 31))))

const isCurrency = (currency) => {
  try {
    return minorUnits(currency) > 0
  } catch {
    return false
  }
}

function isValid(tables) {
  const { transactions: txs, goals, bills, budgets, paydays, days, settings } = tables
  if (!db.tables.every(({ name }) => Array.isArray(tables[name]))) return false

  const ids = Object.fromEntries(db.tables.map(({ name }) => [name, new Set(tables[name].map((row) => row.id))]))
  const uniqueIds = db.tables.every(
    ({ name }) => ids[name].size === tables[name].length && [...ids[name]].every((id) => isText(id) && id),
  )
  const checks = txs.filter((tx) => tx.type === 'balance_check')
  const checkIds = new Set(checks.map((tx) => tx.id))
  const pairs = new Map()
  for (const tx of txs) if (tx.pairId) pairs.set(tx.pairId, [...(pairs.get(tx.pairId) ?? []), tx.type])

  return (
    uniqueIds &&
    txs.every(
      (tx) =>
        TYPES.includes(tx.type) &&
        isAmount(tx.amount, tx.type === 'balance_check' ? 0 : 1) &&
        isDate(tx.date) &&
        [tx.description, tx.note].every(isText) &&
        [tx.category, tx.paymentMethod].every(orNull(isText)) &&
        orNull((id) => checkIds.has(id))(tx.checkId) &&
        (tx.type.startsWith('goal_') ? ids.goals.has(tx.goalId) : tx.goalId === null) &&
        orNull((id) => ids.bills.has(id) && isDate(tx.billDueDate))(tx.billId) &&
        orNull((id) => ids.paydays.has(id))(tx.paydayDate) &&
        orNull((id) => pairs.get(id).toSorted().join() === 'expense,goal_out')(tx.pairId),
    ) &&
    checks.every((tx) => isAmount(tx.seq)) &&
    new Set(checks.map((tx) => tx.seq)).size === checks.length &&
    goals.every(
      (g) =>
        isText(g.name) && orNull(isAmount)(g.target) && orNull(isDate)(g.targetDate) &&
        ['active', 'paused', 'completed', 'archived'].includes(g.status) && goalBalance(txs, g.id) >= 0 &&
        orMissing(isTime)(g.completedAt),
    ) &&
    bills.every(
      (b) =>
        isText(b.name) && isAmount(b.amount) && isText(b.category) && b.schedules.length > 0 &&
        b.schedules.every(isSchedule) && b.skipped.every(isDate) && orNull(isDate)(b.stoppedOn),
    ) &&
    budgets.every((b) => isAmount(b.limit)) &&
    paydays.every((p) => isDate(p.id) && ['received', 'missed', 'schedule_changed'].includes(p.status)) &&
    days.every(
      (d) =>
        isDate(d.id) && orNull((n) => isAmount(n, 0) && n <= DAILY_LIMIT)(d.points) && isYesNo(d.nothingSpent) &&
        orNull((quests) => quests.every((q) => QUESTS.includes(q.kind)))(d.quests),
    ) &&
    settings.length === 1 &&
    settings.every(
      (s) =>
        s.id === 'app' && isCurrency(s.currency) && s.paySchedules.every(isSchedule) &&
        ['weekly', 'monthly'].includes(s.budgetPeriod) && isAmount(s.noticeAt) && orNull(isAmount)(s.usualPay) &&
        [s.nickname, s.theme].every(isText) && [s.diggyMoves, s.forestIntroSeen].every(orMissing(isYesNo)) && s.onboarded === true &&
        orMissing(orNull(isTime))(s.setupDoneAt) && orMissing(isAmount)(s.celebratedLevel) &&
        orMissing((ids) => Array.isArray(ids) && ids.every(isText))(s.celebratedGoals) &&
        [s.lastChangeAt, s.lastExportAt].every(orNull(isTime)) &&
        [s.firstUsedOn, s.paydaySnoozedOn, s.backupSnoozedUntil].every(orNull(isDate)),
    )
  )
}

export function readBackup(text) {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'not_owl' }
  }
  if (file?.app !== APP_ID) return { ok: false, reason: 'not_owl' }
  if (file.formatVersion > FORMAT_VERSION) return { ok: false, reason: 'newer_version' }
  try {
    if (file.formatVersion === 1) file.tables.days = [] // from before the forest
    if (!isAmount(file.formatVersion) || !isTime(file.exportedAt) || !isValid(file.tables)) return { ok: false, reason: 'damaged' }
  } catch {
    // A row with missing parts makes a check above throw.
    return { ok: false, reason: 'damaged' }
  }
  const counts = Object.fromEntries(db.tables.map(({ name }) => [name, file.tables[name].length]))
  return { ok: true, data: { exportedAt: file.exportedAt, tables: file.tables }, counts }
}

export const restoreBackup = ({ tables }) =>
  db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear()
      await table.bulkAdd(tables[table.name])
    }
  })

export const resetAll = () =>
  db.transaction('rw', db.tables, () => Promise.all(db.tables.map((table) => table.clear())))

export function backupDue({ settings, today }) {
  const { lastChangeAt, lastExportAt, backupSnoozedUntil, firstUsedOn } = settings
  if (!lastChangeAt || lastChangeAt <= lastExportAt) return false
  if (backupSnoozedUntil && today < backupSnoozedUntil) return false
  if (lastExportAt) return daysBetween(localDate(new Date(lastExportAt)), today) > NUDGE_DAYS
  return Boolean(firstUsedOn) && daysBetween(firstUsedOn, today) >= NUDGE_DAYS
}
