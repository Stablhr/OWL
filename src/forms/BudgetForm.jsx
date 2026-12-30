import { useState } from 'react'
import { setBudget } from '../data/budgets.js'
import { EXPENSE_CATEGORIES } from '../money/categories.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import { labelOf } from '../ui/format.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'
import { useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'

export const budgetName = (id) => (id === 'overall' ? 'All spending' : labelOf(id))

export default function BudgetForm({ budget, onClose }) {
  const { budgets, settings } = useOwl()
  const { currency, budgetPeriod } = settings
  const free = ['overall', ...EXPENSE_CATEGORIES].filter((id) => !budgets.some((b) => b.id === id))
  const [id, setId] = useState(budget?.id ?? free[0])
  const [limit, setLimit] = useState(amountText(budget?.limit, currency))
  const { submit, saving, error, setError } = useSubmit()

  async function run(value, text) {
    if (!(await submit(() => setBudget(id, value)))) return
    showToast({ text })
    onClose()
  }
  function save(e) {
    e.preventDefault()
    const read = readAmount(limit, currency)
    if (read.error) setError(read.error)
    else run(read.value, 'Saved')
  }

  return (
    <Sheet title={budget ? `${budgetName(budget.id)} budget` : 'Add a budget'} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        {!budget && (
          <Field as="select" label="Budget for" value={id} onChange={(e) => setId(e.target.value)}>
            {free.map((option) => <option key={option} value={option}>{budgetName(option)}</option>)}
          </Field>
        )}
        <MoneyInput label={`Limit each ${budgetPeriod === 'weekly' ? 'week' : 'month'}`} hint="It repeats until you change it." currency={currency} value={limit} error={error} onChange={setLimit} />
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
        {budget && <Button look="danger" className="w-full" disabled={saving} onClick={() => run(null, 'Budget removed')}>Remove budget</Button>}
      </form>
    </Sheet>
  )
}
