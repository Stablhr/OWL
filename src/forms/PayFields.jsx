import { addDays, isDate } from '../money/dates.js'
import { occurrences } from '../money/schedule.js'
import Field from '../ui/Field.jsx'
import { messageFor } from '../ui/messages.js'

export const NO_PAY = { kind: '', day1: '15', day2: '31', date: '' }

const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))
const dayName = (day) => (day === '31' ? '31 or last day' : day)

const DayPicker = ({ label, value, onChange }) => (
  <Field as="select" label={label} value={value} onChange={(e) => onChange(e.target.value)}>
    {DAYS.map((day) => <option key={day} value={day}>{dayName(day)}</option>)}
  </Field>
)

// Turns the fields into { schedule } or { error }. The first payday is the first one on or after `from`.
export function readPay({ kind, day1, day2, date }, from) {
  if (kind === 'irregular') return { schedule: { kind } }
  if (kind === 'weekly' || kind === 'biweekly') {
    if (!isDate(date)) return { error: messageFor('invalid_date') }
    if (date < from) return { error: messageFor('past_date') }
    return { schedule: { kind, anchor: date } }
  }
  const days = kind === 'monthly' ? [Number(day1)] : [Number(day1), Number(day2)]
  const [anchor] = occurrences({ kind, anchor: from, days, until: null }, from, addDays(from, 62))
  return { schedule: { kind, anchor, days } }
}

export default function PayFields({ value, onChange, error, from }) {
  const set = (changes) => onChange({ ...value, ...changes })
  return (
    <>
      <Field as="select" label="How often are you paid?" value={value.kind} onChange={(e) => set({ kind: e.target.value })}>
        <option value="" disabled>Choose one</option>
        <option value="twice_monthly">Twice a month</option>
        <option value="monthly">Once a month</option>
        <option value="biweekly">Every two weeks</option>
        <option value="weekly">Every week</option>
        <option value="irregular">It varies</option>
      </Field>
      {value.kind === 'twice_monthly' && (
        <div className="grid grid-cols-2 gap-3">
          <DayPicker label="First day" value={value.day1} onChange={(day1) => set({ day1 })} />
          <DayPicker label="Second day" value={value.day2} onChange={(day2) => set({ day2 })} />
        </div>
      )}
      {value.kind === 'monthly' && <DayPicker label="Day of the month" value={value.day1} onChange={(day1) => set({ day1 })} />}
      {(value.kind === 'weekly' || value.kind === 'biweekly') && (
        <Field type="date" label="Next payday" min={from} value={value.date} error={error} onChange={(e) => set({ date: e.target.value })} />
      )}
    </>
  )
}
