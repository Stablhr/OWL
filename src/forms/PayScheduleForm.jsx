import { useState } from 'react'
import { changePaySchedule } from '../data/paydays.js'
import { addDays } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import { useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'
import PayFields, { NO_PAY, readPay } from './PayFields.jsx'

export default function PayScheduleForm({ onClose }) {
  const { settings, paydays } = useOwl()
  const today = useToday()
  const now = settings.paySchedules.at(-1)
  const [day1, day2] = now?.days ?? []
  const [pay, setPay] = useState({
    ...NO_PAY, kind: now?.kind ?? '', day1: String(day1 ?? NO_PAY.day1), day2: String(day2 ?? NO_PAY.day2),
  })
  const { submit, saving, error, setError } = useSubmit()
  // A payday that is already recorded cannot be the first of the new schedule.
  const settled = paydays.filter((p) => p.status !== 'schedule_changed').map((p) => p.id).sort().at(-1)
  const from = settled >= today ? addDays(settled, 1) : today

  async function save(e) {
    e.preventDefault()
    if (!pay.kind) return setError('Choose how often you are paid.')
    const read = readPay(pay, from)
    if (read.error) return setError(read.error)
    if (!(await submit(() => changePaySchedule(read.schedule, today)))) return
    showToast({ text: 'Saved' })
    onClose()
  }

  return (
    <Sheet title="Pay schedule" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <PayFields value={pay} from={from} onChange={setPay} />
        <p className="text-sm text-quiet">This applies from your next payday. Owllet stops asking about earlier paydays you haven't answered.</p>
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
      </form>
    </Sheet>
  )
}
