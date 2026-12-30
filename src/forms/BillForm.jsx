import { useState } from 'react'
import { EXPENSE_CATEGORIES } from '../money/categories.js'
import { isDate } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import { labelOf } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'

const REPEATS = [['monthly', 'Every month'], ['weekly', 'Every week'], ['yearly', 'Every year'], ['once', 'Only once']]

export const billSchedule = (kind, date) => ({ kind, anchor: date, days: kind === 'monthly' ? [Number(date.slice(8))] : [] })

export function RepeatFields({ kind, date, onChange, error }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field type="date" label="Next due date" value={date} error={error} onChange={(e) => onChange({ kind, date: e.target.value })} />
      <Field as="select" label="Repeats" value={kind} onChange={(e) => onChange({ kind: e.target.value, date })}>
        {REPEATS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>
    </div>
  )
}

export default function BillForm({ bill, currency, submitLabel, saving, error, onSave }) {
  const [name, setName] = useState(bill?.name ?? '')
  const [amount, setAmount] = useState(amountText(bill?.amount, currency))
  const [category, setCategory] = useState(bill?.category ?? 'bills')
  const [repeat, setRepeat] = useState({ kind: 'monthly', date: '' })
  const [errors, setErrors] = useState({})

  function save(e) {
    e.preventDefault()
    const read = readAmount(amount, currency)
    const found = {
      name: name.trim() ? undefined : messageFor('needs_name'),
      amount: read.error,
      date: bill || isDate(repeat.date) ? undefined : messageFor('invalid_date'),
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return
    const fields = { name: name.trim(), amount: read.value, category }
    onSave(bill ? { id: bill.id, ...fields } : { ...fields, schedule: billSchedule(repeat.kind, repeat.date) })
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <Field label="Bill name" value={name} maxLength={60} error={errors.name} onChange={(e) => setName(e.target.value)} />
      <MoneyInput label="Usual amount" currency={currency} value={amount} error={errors.amount} onChange={setAmount} />
      {!bill && <RepeatFields {...repeat} error={errors.date} onChange={setRepeat} />}
      <Field as="select" label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
        {EXPENSE_CATEGORIES.map((id) => <option key={id} value={id}>{labelOf(id)}</option>)}
      </Field>
      {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
      <Button type="submit" look={submitLabel === 'Add this bill' ? 'secondary' : 'primary'} className="w-full" disabled={saving}>{submitLabel}</Button>
    </form>
  )
}
