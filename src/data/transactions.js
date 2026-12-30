import { isDate, localDate } from '../money/dates.js'
import { cashBalance, defaultCheckId, goalBalance, latestCheck, setAside } from '../money/ledger.js'
import { db } from './db.js'
import { OwlError } from './errors.js'
import { act, getSettings } from './settings.js'

const BLANK = {
  category: null, description: '', note: '', paymentMethod: null, checkId: null, goalId: null,
  billId: null, billDueDate: null, paydayDate: null, pairId: null,
}

export function assertAmount(amount, min = 1) {
  if (!Number.isSafeInteger(amount) || amount < min) throw new OwlError('invalid_amount')
}

export function assertDate(date) {
  if (!isDate(date)) throw new OwlError('invalid_date')
}

export function cleanName(name) {
  if (!name?.trim()) throw new OwlError('needs_name')
  return name.trim()
}

function assertRow(row) {
  assertAmount(row.amount, row.type === 'balance_check' ? 0 : 1)
  assertDate(row.date)
  if (row.date > localDate()) throw new OwlError('future_date')
}

function checkFor(date, txs, included) {
  const latest = latestCheck(txs)
  if (!latest) return null
  if (included === false) return latest.id
  const usual = defaultCheckId(date, txs)
  return included && usual === latest.id ? defaultCheckId(date, txs.filter((tx) => tx !== latest)) : usual
}

export async function assertGoalsNotNegative(goalIds) {
  const txs = await db.transactions.toArray()
  if (goalIds.some((id) => id && goalBalance(txs, id) < 0)) throw new OwlError('goal_below_zero')
}

export async function assertUnassigned(amount) {
  const txs = await db.transactions.toArray()
  const cash = cashBalance(txs)
  if (cash === null) throw new OwlError('needs_balance')
  if (amount > cash - setAside(txs)) throw new OwlError('more_than_unassigned')
}

export const addTransaction = ({ included, ...input }) =>
  act(async () => {
    const now = Date.now()
    const row = { ...BLANK, ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now }
    assertRow(row)
    if (!row.type.startsWith('goal_')) row.checkId = checkFor(row.date, await db.transactions.toArray(), included)
    if (row.goalId && !(await db.goals.get(row.goalId))) throw new OwlError('not_found')
    await db.transactions.add(row)
    await assertGoalsNotNegative([row.goalId])
    return row.id
  })

export const updateRow = (id, { included, ...changes }) =>
  act(async () => {
    const row = await db.transactions.get(id)
    if (!row) throw new OwlError('not_found')
    const next = { ...row, ...changes, id, updatedAt: Date.now() }
    assertRow(next)
    if (!row.type.startsWith('goal_') && (next.date !== row.date || included !== undefined)) {
      next.checkId = checkFor(next.date, await db.transactions.toArray(), included)
    }
    await db.transactions.put(next)
    await assertGoalsNotNegative([next.goalId])
  })

export const updateTransaction = (id, changes) =>
  act(async () => {
    const row = await db.transactions.get(id)
    if (row?.pairId) throw new OwlError('edit_as_purchase')
    if (row?.type === 'goal_in' && changes.amount > row.amount) await assertUnassigned(changes.amount - row.amount)
    await updateRow(id, changes)
  })

export const addBalanceCheck = ({ amount, date = localDate() }) =>
  act(async () => {
    const txs = await db.transactions.toArray()
    const now = Date.now()
    const row = {
      ...BLANK, id: crypto.randomUUID(), type: 'balance_check', amount, date,
      seq: (latestCheck(txs)?.seq ?? 0) + 1, previousCash: cashBalance(txs), createdAt: now, updatedAt: now,
    }
    assertRow(row)
    await db.transactions.add(row)
    return row.id
  })

// Money returned to an archived goal must stay visible, so the goal becomes active again.
async function reviveGoals(goalIds) {
  const txs = await db.transactions.toArray()
  const withMoney = goalIds.filter((id) => id && goalBalance(txs, id) > 0)
  await db.goals.where('id').anyOf(withMoney).and((goal) => goal.status === 'archived').modify({ status: 'active' })
}

// Returns copies of everything it changed, for undoDelete.
export const deleteTransaction = (id) =>
  act(async (stamp) => {
    const row = await db.transactions.get(id)
    if (!row) throw new OwlError('not_found')
    const removed = row.pairId ? await db.transactions.where({ pairId: row.pairId }).toArray() : [row]
    let moved = []

    if (row.type === 'balance_check') {
      const txs = await db.transactions.toArray()
      if (latestCheck(txs).id !== id) throw new OwlError('not_latest_check')
      const previous = latestCheck(txs.filter((tx) => tx.id !== id))
      moved = txs.filter((tx) => tx.checkId === id)
      await db.transactions.bulkPut(moved.map((tx) => ({ ...tx, checkId: previous?.id ?? null })))
    }

    const paydays = (await db.paydays.bulkGet(removed.flatMap((tx) => tx.paydayDate ?? []))).filter(Boolean)
    await db.paydays.bulkDelete(paydays.map((p) => p.id))
    await db.transactions.bulkDelete(removed.map((tx) => tx.id))
    await assertGoalsNotNegative(removed.map((tx) => tx.goalId))
    await reviveGoals(removed.map((tx) => tx.goalId))
    return { removed, moved, paydays, stamp }
  })

// Only the most recent change can be undone, so an undo never overwrites newer records.
export const undoDelete = ({ removed, moved, paydays, stamp }) =>
  act(async () => {
    if (await db.transactions.get(removed[0].id)) return
    if ((await getSettings()).lastChangeAt !== stamp) throw new OwlError('changed_since')
    await db.transactions.bulkPut([...removed, ...moved])
    await db.paydays.bulkPut(paydays)
  })
