import { useState } from 'react'
import { archiveGoal, deleteGoal, saveGoal } from '../data/goals.js'
import { GOAL_CATEGORIES } from '../money/categories.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import { labelOf } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'
import { useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'

const PRIORITIES = [['high', 'High'], ['normal', 'Normal'], ['low', 'Low']]
const STATUSES = [['active', 'Saving'], ['paused', 'Paused'], ['completed', 'Completed']]
const options = (list) => list.map(([value, label]) => <option key={value} value={value}>{label}</option>)

export default function GoalForm({ goal, onClose }) {
  const { settings, transactions } = useOwl()
  const { currency } = settings
  const [form, setForm] = useState({
    name: goal?.name ?? '', target: amountText(goal?.target, currency), targetDate: goal?.targetDate ?? '',
    priority: goal?.priority ?? 'normal', category: goal?.category ?? 'other',
    // An archived goal that still holds money is open again once it is edited.
    status: goal?.status === 'archived' ? 'active' : (goal?.status ?? 'active'),
  })
  const [errors, setErrors] = useState({})
  const { submit, saving, error } = useSubmit()
  const set = (key) => (e) => setForm({ ...form, [key]: e.target?.value ?? e })
  const hasHistory = goal && transactions.some((tx) => tx.goalId === goal.id)

  async function run(action, text) {
    if (!(await submit(action))) return
    showToast({ text })
    onClose()
  }
  function save(e) {
    e.preventDefault()
    const target = readAmount(form.target, currency, { optional: true })
    const found = { name: form.name.trim() ? undefined : messageFor('needs_name'), target: target.error }
    setErrors(found)
    if (found.name || found.target) return
    run(() => saveGoal({ ...form, id: goal?.id, target: target.value, targetDate: form.targetDate || null }), 'Saved')
  }

  return (
    <Sheet title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <Field label="What is it for?" maxLength={60} value={form.name} error={errors.name} onChange={set('name')} />
        <MoneyInput label="How much do you need?" hint="Optional" currency={currency} value={form.target} error={errors.target} onChange={set('target')} />
        <Field type="date" label="By when?" hint="Optional. Owllet works out how much to set aside." value={form.targetDate} onChange={set('targetDate')} />
        <div className="grid grid-cols-2 gap-3">
          <Field as="select" label="Priority" value={form.priority} onChange={set('priority')}>{options(PRIORITIES)}</Field>
          <Field as="select" label="Category" value={form.category} onChange={set('category')}>
            {options(GOAL_CATEGORIES.map((id) => [id, labelOf(id)]))}
          </Field>
        </div>
        {goal && <Field as="select" label="Status" value={form.status} onChange={set('status')}>{options(STATUSES)}</Field>}
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
        {hasHistory && <Button look="secondary" className="w-full" disabled={saving} onClick={() => run(() => archiveGoal(goal.id), 'Archived')}>Archive</Button>}
        {goal && !hasHistory && <Button look="danger" className="w-full" disabled={saving} onClick={() => run(() => deleteGoal(goal.id), 'Deleted')}>Delete</Button>}
      </form>
    </Sheet>
  )
}
