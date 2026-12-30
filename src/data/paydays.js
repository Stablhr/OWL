import { addDays, localDate } from '../money/dates.js'
import { changeSchedule, nextPayday, unansweredPaydays } from '../money/schedule.js'
import { db } from './db.js'
import { OwlError } from './errors.js'
import { act, getSettings, saveSettings } from './settings.js'
import { addTransaction } from './transactions.js'

const closedDates = async () => new Set(await db.paydays.toCollection().primaryKeys())

async function close(id, status) {
  if (await db.paydays.get(id)) throw new OwlError('payday_closed')
  const now = Date.now()
  await db.paydays.add({ id, status, createdAt: now, updatedAt: now })
}

export const confirmPayday = ({ paydayDate, ...income }) =>
  act(async () => {
    await close(paydayDate, 'received')
    return addTransaction({ category: 'salary', ...income, type: 'income', paydayDate })
  })

export const missPayday = (date) => act(() => close(date, 'missed'))

// The pay received on setup day was already in the balance the user entered.
export const markPaydayIncluded = (date) => act(() => close(date, 'received'))

export const snoozePayday = (today) => saveSettings({ paydaySnoozedOn: today })

export async function paydayForIncome(date) {
  const { paySchedules } = await getSettings()
  const closed = await closedDates()
  const [oldest] = unansweredPaydays(paySchedules, closed, date)
  if (oldest) return oldest
  const next = nextPayday(paySchedules, closed, date)
  return next && next <= addDays(date, 7) ? next : null
}

export const changePaySchedule = (schedule, today = localDate()) =>
  act(async () => {
    const { paySchedules } = await getSettings()
    const { anchor } = schedule
    if (anchor && anchor < today) throw new OwlError('past_date')

    const settled = (await db.paydays.toArray()).filter((p) => p.status !== 'schedule_changed').map((p) => p.id)
    const next = changeSchedule(paySchedules, schedule, today, settled.sort().at(-1) ?? null)
    for (const date of unansweredPaydays(paySchedules, await closedDates(), today)) {
      if (!anchor || date < anchor) await close(date, 'schedule_changed')
    }
    if (anchor) await db.paydays.filter((p) => p.status === 'schedule_changed' && p.id >= anchor).delete()
    await saveSettings({ paySchedules: next, paydaySnoozedOn: null })
  })
