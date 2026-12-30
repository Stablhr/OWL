import { useState } from 'react'
import { confirmPayday, missPayday, snoozePayday } from '../data/paydays.js'
import IncludedToggle from '../forms/IncludedToggle.jsx'
import { react } from '../owl/diggy.js'
import Button from './Button.jsx'
import { isDoubleTap } from './doubleTap.js'
import { formatDay } from './format.js'
import MoneyInput, { amountText, readAmount } from './MoneyInput.jsx'
import { useOwl } from './owlData.js'
import { showToast } from './Toast.jsx'
import { useSubmit } from './useSubmit.js'

export default function PaydayPrompt({ payday, today, onReceived }) {
  const { settings } = useOwl()
  const [text, setText] = useState(amountText(settings.usualPay, settings.currency))
  const [included, setIncluded] = useState()
  const { submit, saving, error, setError } = useSubmit()

  async function yes(e) {
    e.preventDefault()
    const amount = readAmount(text, settings.currency)
    if (amount.error) return setError(amount.error)
    if (isDoubleTap()) return
    const saved = await submit(() => confirmPayday({ paydayDate: payday, amount: amount.value, date: payday, included }))
    if (!saved) return
    react('party')
    onReceived(amount.value)
  }
  const answer = async (action, reply) => !isDoubleTap() && (await submit(action)) && showToast({ text: reply, act: 'pick' })

  return (
    <form onSubmit={yes} noValidate className="space-y-3 rounded-2xl border-2 border-gold bg-card p-4">
      <h2 id="payday" tabIndex={-1} className="scroll-mt-24 text-lg font-bold outline-none">Did your salary arrive?</h2>
      <p className="text-quiet">Your {formatDay(payday)} payday. Diggy counts it once you say it arrived.</p>
      <MoneyInput label="Amount received" currency={settings.currency} value={text} onChange={setText} error={error} />
      <IncludedToggle date={payday} value={included} onChange={setIncluded} sameDay />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>Yes, it arrived</Button>
        <Button look="secondary" disabled={saving} onClick={() => answer(() => snoozePayday(today), 'OK, Diggy will ask again tomorrow.')}>Not yet</Button>
        <Button look="quiet" disabled={saving} onClick={() => answer(() => missPayday(payday), 'OK, nothing was recorded.')}>Didn't happen</Button>
      </div>
    </form>
  )
}
