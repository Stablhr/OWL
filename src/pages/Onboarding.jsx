import { useEffect, useRef, useState } from 'react'
import Fireflies from '../forest/Fireflies.jsx'
import BillForm from '../forms/BillForm.jsx'
import RestoreSheet from '../forms/RestoreSheet.jsx'
import PayFields, { NO_PAY, readPay } from '../forms/PayFields.jsx'
import { completeOnboarding } from '../data/onboarding.js'
import { formatAmount } from '../money/amount.js'
import { react } from '../owl/diggy.js'
import PetDiggy from '../owl/PetDiggy.jsx'
import InstallStep, { shouldSuggestInstall } from '../pwa/InstallStep.jsx'
import Button from '../ui/Button.jsx'
import { CURRENCIES } from '../ui/currencies.js'
import Field from '../ui/Field.jsx'
import { formatDay } from '../ui/format.js'
import JungleScene from '../ui/JungleScene.jsx'
import MoneyInput, { readAmount } from '../ui/MoneyInput.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'

const EMPTY = {
  names: { nickname: '', currency: 'PHP' },
  money: { cash: '', savings: '' },
  pay: { ...NO_PAY, usualPay: '', includedToday: null },
}
const GREETING = -1
const STEPS = ['names', 'money', 'pay', 'bills']

export default function Onboarding() {
  const today = useToday()
  const [step, setStep] = useState(GREETING)
  const [adviseInstall, setAdviseInstall] = useState(shouldSuggestInstall)
  const [installFor, setInstallFor] = useState(null) // what to do after the install advice
  const [form, setForm] = useState(EMPTY)
  const [restoring, setRestoring] = useState(false)
  const [bills, setBills] = useState([])
  const [addingBill, setAddingBill] = useState(false)
  const [errors, setErrors] = useState({})
  const { submit, saving, error } = useSubmit()
  const heading = useRef(null)
  const moved = useRef(false)

  useEffect(() => {
    if (moved.current) heading.current?.focus()
  }, [step, installFor])

  const name = STEPS[step]
  const { names, money, pay } = form
  const { currency } = names
  const set = (part, changes) => setForm({ ...form, [part]: { ...form[part], ...changes } })
  const paydaySchedule = pay.kind && readPay(pay, today).schedule
  const isPayday = paydaySchedule?.anchor === today

  function go(to) {
    moved.current = true
    setErrors({})
    setStep(to)
  }

  // An installed app keeps its own records, so on an iPhone installing comes before anything is entered.
  function begin(action) {
    moved.current = true
    if (adviseInstall) setInstallFor(() => action)
    else action()
  }
  function skipInstall() {
    setAdviseInstall(false)
    setInstallFor(null)
    installFor()
  }

  function check() {
    if (name === 'money') {
      const cash = readAmount(money.cash, currency, { optional: true, allowZero: true })
      const savings = readAmount(money.savings, currency, { optional: true, allowZero: true })
      const tooMuch = (savings.value ?? 0) > (cash.value ?? 0) && 'This is more than the money you have.'
      return { cash: cash.error, savings: savings.error || (!cash.error && tooMuch) }
    }
    if (name === 'pay' && pay.kind) {
      return {
        pay: readPay(pay, today).error,
        usualPay: readAmount(pay.usualPay, currency, { optional: true }).error,
        included: isPayday && pay.includedToday === null && 'Choose one, so Owllet counts this pay once.',
      }
    }
    return {}
  }

  function next(e) {
    e.preventDefault()
    const found = check()
    if (Object.values(found).some(Boolean)) setErrors(found)
    else go(step + 1)
  }

  const finish = () =>
    submit(async () => {
      const amount = (text) => readAmount(text, currency, { optional: true, allowZero: true }).value
      await completeOnboarding({
        nickname: names.nickname.trim(), currency,
        cash: amount(money.cash), savings: amount(money.savings), bills: bills.map(({ key, ...bill }) => bill),
        pay: pay.kind
          ? { schedule: readPay(pay, today).schedule, usualPay: amount(pay.usualPay), includedToday: isPayday && pay.includedToday }
          : null,
      })
      react('party')
    })

  const title = (children) => (
    <h1 ref={heading} tabIndex={-1} className="font-display text-3xl font-medium outline-none">{children}</h1>
  )

  const greeting = step === GREETING && !installFor

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col bg-card pb-[env(safe-area-inset-bottom)] sm:my-8 sm:min-h-[45rem] sm:overflow-hidden sm:rounded-3xl">
      <div className={`forest relative isolate flex shrink-0 flex-col items-center justify-end overflow-hidden ${greeting ? 'grow pt-2 pb-5' : 'h-36'}`}>
        <JungleScene className="absolute inset-0 -z-1 size-full">{greeting ? <></> : undefined}</JungleScene>
        <Fireflies />
        <PetDiggy
          key={greeting} mood={greeting ? 'happy' : 'thinking'}
          className={`${greeting ? 'w-[min(280px,46dvh)]' : 'w-32'} [&_svg]:h-auto [&_svg]:w-full`}
        />
      </div>
      {/* Each step fills the same space, with its buttons at the bottom, so nothing jumps between steps. */}
      <div className={`relative flex flex-col gap-5 p-5 ${greeting ? '-mt-5 rounded-t-3xl bg-card' : 'flex-1'}`}>
        {greeting ? (
          <>
            {title("Hoot! I'm Diggy.")}
            <p>Tell me when you save or spend. I'll tell you what is safe to use until payday.</p>
            <div className="space-y-1">
              <Button className="w-full" onClick={() => begin(() => go(0))}>Let's start</Button>
              <Button look="quiet" className="w-full" onClick={() => begin(() => setRestoring(true))}>I have a backup file</Button>
            </div>
          </>
        ) : installFor ? <InstallStep heading={heading} onSkip={skipInstall} /> : (
          <>
            <p className="text-sm text-quiet">Step {step + 1} of {STEPS.length}</p>
            {name !== 'bills' && (
              <form onSubmit={next} noValidate className="flex flex-1 flex-col gap-4">
                {name === 'names' && (
                  <>
                    {title('About you')}
                    <p>Everything you enter stays on this device.</p>
                    <Field label="What should we call you?" hint="Optional" autoComplete="nickname" maxLength={40} value={names.nickname} onChange={(e) => set('names', { nickname: e.target.value })} />
                    <Field as="select" label="Currency" disabled={bills.length > 0} hint={bills.length > 0 ? 'Remove the bills you added to change this.' : undefined} value={currency} onChange={(e) => set('names', { currency: e.target.value })}>
                      {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
                    </Field>
                  </>
                )}
                {name === 'money' && (
                  <>
                    {title("What do you have?")}
                    <p>Add up your cash, bank and e-wallet money, including savings.</p>
                    <MoneyInput label="How much money do you have right now?" currency={currency} value={money.cash} error={errors.cash} onChange={(cash) => set('money', { cash })} />
                    <MoneyInput label="How much of that is savings you want to keep apart?" hint="Optional. This becomes your first goal." currency={currency} value={money.savings} error={errors.savings} onChange={(savings) => set('money', { savings })} />
                  </>
                )}
                {name === 'pay' && (
                  <>
                    {title("When are you paid?")}
                    <p>Pay is only counted after you tell Owllet it arrived.</p>
                    <PayFields value={pay} from={today} error={errors.pay} onChange={(changes) => set('pay', changes)} />
                    {pay.kind && <MoneyInput label="Usual amount" hint="Optional" currency={currency} value={pay.usualPay} error={errors.usualPay} onChange={(usualPay) => set('pay', { usualPay })} />}
                    {isPayday && (
                      <fieldset>
                        <legend className="font-semibold">Today is a payday. Is this pay already in the amount you entered?</legend>
                        {[[true, 'Yes, it is included'], [false, 'No, not yet']].map(([value, label]) => (
                          <label key={label} className="flex min-h-11 items-center gap-3">
                            <input type="radio" name="included" className="size-6 accent-(--action)" checked={pay.includedToday === value} onChange={() => set('pay', { includedToday: value })} />
                            {label}
                          </label>
                        ))}
                        {errors.included && <p role="alert" className="text-sm font-semibold text-alert">{errors.included}</p>}
                      </fieldset>
                    )}
                  </>
                )}
                <Button type="submit" className="mt-auto w-full">Continue</Button>
              </form>
            )}
            {name === 'bills' && (
              <div className="flex flex-1 flex-col gap-4">
                {title("Any bills coming up?")}
                <p>Owllet keeps this money out of what is safe to spend.</p>
                {bills.length > 0 && (
                  <ul className="divide-y divide-line">
                    {bills.map((bill) => (
                      <li key={bill.key} className="flex items-center justify-between gap-3 py-1">
                        <span><b>{bill.name}</b>, {formatAmount(bill.amount, currency)}, due {formatDay(bill.schedule.anchor)}</span>
                        <Button look="quiet" aria-label={`Remove ${bill.name}`} onClick={() => setBills(bills.filter((b) => b !== bill))}>Remove</Button>
                      </li>
                    ))}
                  </ul>
                )}
                {addingBill ? (
                  <>
                    <BillForm currency={currency} submitLabel="Add this bill" onSave={(bill) => {
                      setBills([...bills, { ...bill, key: crypto.randomUUID() }])
                      setAddingBill(false)
                    }} />
                    <Button look="quiet" className="w-full" onClick={() => setAddingBill(false)}>Cancel</Button>
                  </>
                ) : (
                  <Button look="secondary" className="w-full" onClick={() => setAddingBill(true)}>
                    {bills.length ? 'Add another bill' : 'Add a bill'}
                  </Button>
                )}
                {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
                {!addingBill && <Button className="mt-auto w-full" disabled={saving} onClick={finish}>Finish</Button>}
              </div>
            )}
            <div className="flex justify-between">
              <Button look="quiet" onClick={() => go(step - 1)}>Back</Button>
              {name !== 'bills' && (
                <Button look="quiet" className="ml-auto" onClick={() => {
                  setForm({ ...form, [name]: name === 'names' ? { ...EMPTY.names, currency } : EMPTY[name] })
                  go(step + 1)
                }}>Skip this step</Button>
              )}
            </div>
          </>
        )}
      </div>
      {restoring && <RestoreSheet onClose={() => setRestoring(false)} />}
    </main>
  )
}
