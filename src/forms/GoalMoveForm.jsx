import { useState } from 'react'
import { addToGoal, takeFromGoal } from '../data/goals.js'
import { goalBalance } from '../money/ledger.js'
import { safeToSpend } from '../money/safeToSpend.js'
import Button from '../ui/Button.jsx'
import MoneyInput, { readAmount } from '../ui/MoneyInput.jsx'
import { useMoney, useOwl, useOwlName } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'

export default function GoalMoveForm({ goal, adding, onClose }) {
  const data = useOwl()
  const money = useMoney()
  const owl = useOwlName()
  const today = useToday()
  const { currency } = data.settings
  const [text, setText] = useState('')
  const { submit, saving, error, setError } = useSubmit()

  const safe = safeToSpend({ ...data, today })
  const limit = adding ? safe && Math.max(0, safe.cash - safe.setAside) : goalBalance(data.transactions, goal.id)
  const amount = readAmount(text, currency)
  const left = adding && safe && amount.value <= limit ? safe.amount - amount.value : 0

  async function save(e) {
    e.preventDefault()
    if (amount.error) return setError(amount.error)
    if (limit !== null && amount.value > limit) {
      return setError(adding ? `You have ${money(limit)} outside your goals.` : `This goal holds ${money(limit)}.`)
    }
    const move = { goalId: goal.id, amount: amount.value, date: today }
    if (!(await submit(() => (adding ? addToGoal(move) : takeFromGoal(move))))) return
    showToast({
      text: adding
        ? `Nice work. You set aside ${money(amount.value)} for ${goal.name}.`
        : `${money(amount.value)} is back in your spending money.`,
    })
    onClose()
  }

  return (
    <Sheet title={adding ? `Add money to ${goal.name}` : `Move money back from ${goal.name}`} onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <p>{adding ? `The money stays in your account. ${owl} only stops counting it as safe to spend.` : `This goal holds ${money(limit)}.`}</p>
        <MoneyInput label="How much?" currency={currency} value={text} error={error} onChange={setText} data-autofocus />
        {left < 0 && <p role="status" className="font-semibold">You can do this, but you would be {money(-left)} short {safe.basis === 'payday' ? 'until payday' : 'for the next 30 days'}.</p>}
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
      </form>
    </Sheet>
  )
}
