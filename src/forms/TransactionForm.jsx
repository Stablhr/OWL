import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router'
import { addToGoal, buyFromGoal, updatePurchase } from '../data/goals.js'
import { confirmPayday, paydayForIncome } from '../data/paydays.js'
import { addTransaction, deleteTransaction, undoDelete, updateTransaction } from '../data/transactions.js'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../money/categories.js'
import { goalBalance, latestCheck } from '../money/ledger.js'
import Button from '../ui/Button.jsx'
import Choices from '../ui/Choices.jsx'
import Field, { Toggle } from '../ui/Field.jsx'
import { formatDay, formatFullDay, labelOf } from '../ui/format.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { newestFirst, titleOf } from '../ui/TransactionRow.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'
import GoalWarning from './GoalWarning.jsx'
import IncludedToggle, { mayBeIncluded } from './IncludedToggle.jsx'

const METHODS = ['cash', 'e_wallet', 'card', 'bank_transfer', 'other']
const TYPES = [
  { id: 'expense', label: 'Expense' }, { id: 'income', label: 'Income' },
  { id: 'refund', label: 'Refund' }, { id: 'goal_in', label: 'Goal' },
]
const choices = (ids) => ids.map((id) => ({ id, label: labelOf(id) }))

function DeleteButton({ tx, onDone, submit, saving }) {
  async function remove() {
    let token
    if (!(await submit(async () => (token = await deleteTransaction(tx.id))))) return
    showToast({ text: 'Deleted', act: 'startled', undo: () => undoDelete(token) })
    onDone()
  }
  return <Button look="danger" className="w-full" disabled={saving} onClick={remove}>Delete</Button>
}

function BalanceDetails({ tx, onClose }) {
  const money = useMoney()
  const { submit, saving, error } = useSubmit()
  const difference = tx.amount - tx.previousCash
  return (
    <Sheet title="Balance entered" onClose={onClose}>
      <div className="space-y-4">
        <p>You had {money(tx.amount)} on {formatFullDay(tx.date)}.</p>
        {tx.previousCash !== null && difference !== 0 && (
          <p>That was {money(Math.abs(difference))} {difference > 0 ? 'more' : 'less'} than Owllet showed.</p>
        )}
        <p className="text-quiet">Deleting it brings back the balance from before. Your other records stay.</p>
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <DeleteButton {...{ tx, submit, saving }} onDone={onClose} />
      </div>
    </Sheet>
  )
}

// Adds a record, on `date` if given, or edits `tx`. With `buyFrom`, records a purchase paid from that goal.
function RecordForm({ tx, buyFrom, date: startDate, onClose }) {
  const { transactions, goals, settings } = useOwl()
  const { currency } = settings
  const money = useMoney()
  const today = useToday()
  const { submit, saving, error } = useSubmit()

  const used = tx?.pairId && transactions.find((t) => t.pairId === tx.pairId && t.type === 'goal_out')
  const goal = buyFrom ?? (used && goals.find((g) => g.id === used.goalId))
  const inGoal = goal ? goalBalance(transactions, goal.id) + (used?.amount ?? 0) : 0
  const openGoals = goals.filter((g) => g.status === 'active')
  const lastMethod = () => transactions.toSorted(newestFirst).find((t) => t.type === 'expense' && t.paymentMethod)?.paymentMethod

  const [type, setType] = useState(tx?.type ?? 'expense')
  const [amount, setAmount] = useState(amountText(tx?.amount, currency))
  const [fromGoal, setFromGoal] = useState(amountText(used?.amount ?? (buyFrom ? inGoal : null), currency))
  const [category, setCategory] = useState(tx?.category ?? null)
  const [goalId, setGoalId] = useState(openGoals[0]?.id ?? '')
  const [date, setDate] = useState(tx?.date ?? startDate ?? today)
  const [description, setDescription] = useState(tx?.description ?? '')
  const [note, setNote] = useState(tx?.note ?? '')
  const [paymentMethod, setPaymentMethod] = useState(tx ? (tx.paymentMethod ?? '') : (lastMethod() ?? ''))
  const [included, setIncluded] = useState()
  const [isPayday, setIsPayday] = useState(true)
  const [errors, setErrors] = useState({})

  const isGoalMove = type.startsWith('goal_')
  const isSalary = !tx && type === 'income' && category === 'salary'
  const payday = useLiveQuery(() => (isSalary && date ? paydayForIncome(date) : null), [isSalary, date])
  const wasIncluded = tx && date === tx.date ? tx.checkId !== latestCheck(transactions)?.id : undefined

  function changeType(next) {
    setType(next)
    setCategory(null)
    setErrors({})
  }

  async function save(e) {
    e.preventDefault()
    const price = readAmount(amount, currency)
    const part = goal ? readAmount(fromGoal, currency) : {}
    const found = {
      amount: price.error,
      fromGoal: part.error ?? (part.value > Math.min(inGoal, price.value ?? Infinity)
        ? `This goal holds ${money(inGoal)}. Enter that or less, up to the price.` : undefined),
      category: isGoalMove || category ? undefined : 'Choose a category.',
      date: !date ? 'Choose a date.' : date > today ? 'Choose today or an earlier date.' : undefined,
    }
    setErrors(found)
    if (Object.values(found).some(Boolean)) return

    const row = { amount: price.value, date }
    const details = {
      ...row, category, description: description.trim(), note: note.trim(), paymentMethod: paymentMethod || null,
      included: mayBeIncluded(date, transactions) ? included : undefined,
    }
    const saved = await submit(() => {
      if (buyFrom) return buyFromGoal({ goalId: buyFrom.id, fromGoal: part.value, expense: details })
      if (used) return updatePurchase(tx.pairId, { fromGoal: part.value, expense: details })
      if (tx) return updateTransaction(tx.id, isGoalMove ? row : details)
      if (isGoalMove) return addToGoal({ goalId, ...row })
      if (payday && isPayday) return confirmPayday({ paydayDate: payday, ...details })
      return addTransaction({ type, ...details })
    })
    if (!saved) return
    const goalName = goals.find((g) => g.id === goalId)?.name
    showToast({
      text: !tx && isGoalMove ? `Saved. You set aside ${money(price.value)} for ${goalName}.` : 'Saved',
      act: !tx && (isGoalMove || (payday && isPayday)) ? 'party' : 'cheer',
    })
    onClose()
  }

  const title = buyFrom ? `Use money from ${buyFrom.name}` : tx ? titleOf(tx, goals) : 'Add'
  const noGoals = !tx && isGoalMove && !openGoals.length

  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        {!tx && !buyFrom && <Choices legend="Kind of record" hideLegend name="type" options={TYPES} value={type} onChange={changeType} />}
        {noGoals ? (
          <p>You don't have an active goal yet. <Link to="/goals" onClick={onClose} className="font-semibold underline">Create one</Link> first.</p>
        ) : (
          <>
            <MoneyInput label={goal ? 'Price' : 'Amount'} currency={currency} value={amount} error={errors.amount} onChange={setAmount} data-autofocus={tx ? undefined : true} />
            {!tx && isGoalMove && <GoalWarning amount={readAmount(amount, currency).value} />}
            {goal && (
              <MoneyInput label={`How much comes from ${goal.name}?`} hint={`It holds ${money(inGoal)}. The rest comes from your other money.`} currency={currency} value={fromGoal} error={errors.fromGoal} onChange={setFromGoal} />
            )}
            {!tx && isGoalMove && (
              <Field as="select" label="Goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
                {openGoals.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Field>
            )}
            {!isGoalMove && (
              <Choices legend="Category" name="category" value={category} error={errors.category} onChange={setCategory}
                options={choices(type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)} />
            )}
            <Field type="date" label="Date" max={today} value={date} error={errors.date} onChange={(e) => setDate(e.target.value)} />
            {!isGoalMove && (
              <>
                <IncludedToggle date={date} value={included ?? wasIncluded} onChange={setIncluded} />
                {payday && <Toggle label={`This is my ${formatDay(payday)} pay`} hint="Owllet won't ask about that payday again." checked={isPayday} onChange={setIsPayday} />}
                <details open={Boolean(tx)}>
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline decoration-line underline-offset-4">More details</summary>
                  <div className="space-y-4 pb-2">
                <Field label="Description" hint="Optional" maxLength={80} value={description} onChange={(e) => setDescription(e.target.value)} />
                {type === 'expense' && (
                  <Field as="select" label="Paid with" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="">Not set</option>
                    {METHODS.map((id) => <option key={id} value={id}>{labelOf(id)}</option>)}
                  </Field>
                )}
                <Field label="Note" hint="Optional" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
                  </div>
                </details>
              </>
            )}
            {/* Stays in view, so a quick expense never needs scrolling. */}
            <div className="sticky bottom-0 -mx-5 space-y-2 bg-card px-5 py-3">
              {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>Save</Button>
            </div>
            {tx && <DeleteButton {...{ tx, submit, saving }} onDone={onClose} />}
          </>
        )}
      </form>
    </Sheet>
  )
}

export default function TransactionForm({ tx, ...props }) {
  const { transactions } = useOwl()
  // Either half of a goal purchase opens the purchase itself. Kept from the start, so a record deleted in
  // another window is reported on Save, not added again.
  const [main] = useState(() => (tx?.pairId ? transactions.find((t) => t.pairId === tx.pairId && t.type === 'expense') : tx))
  if (tx?.type === 'balance_check') return <BalanceDetails tx={tx} {...props} />
  return <RecordForm tx={main} {...props} />
}
