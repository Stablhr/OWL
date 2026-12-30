import { useState } from 'react'
import { addBalanceCheck } from '../data/transactions.js'
import { cashBalance } from '../money/ledger.js'
import Button from '../ui/Button.jsx'
import MoneyInput, { readAmount } from '../ui/MoneyInput.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'

export default function BalanceForm({ onClose }) {
  const { transactions, settings } = useOwl()
  const money = useMoney()
  const cash = cashBalance(transactions)
  const [text, setText] = useState('')
  const { submit, saving, error, setError } = useSubmit()

  async function save(e) {
    e.preventDefault()
    const amount = readAmount(text, settings.currency, { allowZero: true })
    if (amount.error) return setError(amount.error)
    if (await submit(() => addBalanceCheck({ amount: amount.value }))) {
      showToast({ text: `Saved. Your balance is ${money(amount.value)}.` })
      onClose()
    }
  }

  return (
    <Sheet title="Your balance" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <p>
          Add up your cash, bank and e-wallet money, including savings.
          {cash !== null && ` Owllet currently shows ${money(cash)}.`}
        </p>
        <MoneyInput
          label="How much money do you have right now?" currency={settings.currency} value={text} onChange={setText}
          error={error} hint="Everything you already recorded counts as included in this amount."
        />
        <Button type="submit" className="w-full" disabled={saving}>Save</Button>
      </form>
    </Sheet>
  )
}
