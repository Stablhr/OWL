import { useState } from 'react'
import { changeBillSchedule, payBill, saveBill, stopBill } from '../data/bills.js'
import { isDate } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import { formatDay } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'
import { useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'
import BillForm, { billSchedule, RepeatFields } from './BillForm.jsx'
import IncludedToggle, { mayBeIncluded } from './IncludedToggle.jsx'

export function PayBillSheet({ bill, dueDate, onClose }) {
  const { transactions, settings } = useOwl()
  const today = useToday()
  const [amount, setAmount] = useState(amountText(bill.amount, settings.currency))
  const [date, setDate] = useState(today)
  const [included, setIncluded] = useState()
  const { submit, saving, error, setError } = useSubmit()

  async function save(e) {
    e.preventDefault()
    const read = readAmount(amount, settings.currency)
    if (read.error) return setError(read.error)
    const saved = await submit(() => payBill({
      billId: bill.id, dueDate, amount: read.value, date, included: mayBeIncluded(date, transactions) ? included : undefined,
    }))
    if (!saved) return
    showToast({ text: `${bill.name} is paid.`, act: 'salute' })
    onClose()
  }

  return (
    <Sheet title={`${bill.name}, due ${formatDay(dueDate)}`} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <MoneyInput label="Amount paid" currency={settings.currency} value={amount} onChange={setAmount} />
        <Field type="date" label="Paid on" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        <IncludedToggle date={date} value={included} onChange={setIncluded} />
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
      </form>
    </Sheet>
  )
}

export function EditBillSheet({ bill, onClose }) {
  const { settings } = useOwl()
  const today = useToday()
  const details = useSubmit()
  const dates = useSubmit()
  const [repeat, setRepeat] = useState({ kind: bill?.schedules.at(-1).kind ?? 'monthly', date: '' })

  async function run({ submit }, action, text) {
    if (!(await submit(action))) return
    showToast({ text })
    onClose()
  }
  function saveDates() {
    if (!isDate(repeat.date)) return dates.setError(messageFor('invalid_date'))
    run(dates, () => changeBillSchedule(bill.id, billSchedule(repeat.kind, repeat.date), today), 'Saved')
  }

  return (
    <Sheet title={bill ? 'Edit bill' : 'Add a bill'} onClose={onClose}>
      <BillForm bill={bill} currency={settings.currency} submitLabel="Save" saving={details.saving} error={details.error} onSave={(fields) => run(details, () => saveBill(fields), 'Saved')} />
      {bill && (
        <div className="mt-4 space-y-4">
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline decoration-line underline-offset-4">Change when it is due</summary>
            <div className="space-y-3 pb-2">
              <RepeatFields {...repeat} onChange={setRepeat} error={dates.error} />
              <p className="text-sm text-quiet">Anything already overdue stays on your list.</p>
              <Button look="secondary" className="w-full" disabled={dates.saving} onClick={saveDates}>Save new dates</Button>
            </div>
          </details>
          <Button look="danger" className="w-full" disabled={details.saving} onClick={() => run(details, () => stopBill(bill.id, today), 'Stopped. Past payments are kept.')}>Stop this bill</Button>
        </div>
      )}
    </Sheet>
  )
}
