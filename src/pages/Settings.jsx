import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { resetAll } from '../data/backup.js'
import { saveSettings } from '../data/settings.js'
import { storageStatus } from '../data/storage.js'
import BalanceForm from '../forms/BalanceForm.jsx'
import PayScheduleForm from '../forms/PayScheduleForm.jsx'
import RestoreSheet from '../forms/RestoreSheet.jsx'
import { localDate } from '../money/dates.js'
import { cashBalance } from '../money/ledger.js'
import { nextPayday } from '../money/schedule.js'
import Button from '../ui/Button.jsx'
import Choices from '../ui/Choices.jsx'
import { CURRENCIES } from '../ui/currencies.js'
import ExportButton from '../ui/ExportButton.jsx'
import Field from '../ui/Field.jsx'
import { formatDay, formatFullDay } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import MoneyInput, { amountText, readAmount } from '../ui/MoneyInput.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import Sheet from '../ui/Sheet.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useSubmit } from '../ui/useSubmit.js'
import { useToday } from '../ui/useToday.js'

const THEMES = [{ id: 'system', label: 'Same as device' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]
const DIGGY = [{ id: 'moves', label: 'Moves around' }, { id: 'still', label: 'Still' }]
const STORAGE = {
  granted: 'Your browser has agreed to keep these records.',
  denied: 'Your browser has not agreed to protect these records, so it could clear them when space runs low. Export a backup regularly.',
  unsupported: "Your browser can't say whether it protects these records. Export a backup regularly.",
}
const NOTICE = ['50', '60', '70', '80', '90']

const Section = ({ title, id, children }) => (
  <section id={id} aria-labelledby={`${title}-title`} className="scroll-mt-4 space-y-4 rounded-2xl bg-card p-4">
    <h2 id={`${title}-title`} className="text-lg font-bold">{title}</h2>
    {children}
  </section>
)

// Settings that save as soon as they change.
async function change(changes) {
  try {
    await saveSettings(changes)
  } catch (e) {
    showToast({ text: messageFor(e.code), act: 'oops' })
  }
}

function Names() {
  const { settings, transactions, bills, goals, budgets } = useOwl()
  // Only what was typed is kept here, so a restored backup shows its own values.
  const [typed, setTyped] = useState({})
  const { nickname } = { ...settings, ...typed }
  const { submit, saving, error } = useSubmit()
  const locked = Boolean(settings.usualPay || transactions.length || bills.length || budgets.length || goals.some((g) => g.target !== null))

  async function save(e) {
    e.preventDefault()
    if (!(await submit(() => saveSettings({ nickname: nickname.trim() })))) return
    setTyped({})
    showToast({ text: 'Saved' })
  }
  return (
    <Section title="You">
      <form onSubmit={save} className="space-y-4">
        <Field label="Your name" maxLength={40} autoComplete="nickname" value={nickname} onChange={(e) => setTyped({ nickname: e.target.value })} />
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <Button type="submit" look="secondary" disabled={saving}>Save name</Button>
      </form>
      <Field as="select" label="Currency" disabled={locked} hint={locked ? messageFor('currency_locked') : undefined} value={settings.currency} onChange={(e) => change({ currency: e.target.value })}>
        {CURRENCIES.map((code) => <option key={code}>{code}</option>)}
      </Field>
    </Section>
  )
}

function Pay({ onSchedule }) {
  const { settings, paydays } = useOwl()
  const next = nextPayday(settings.paySchedules, new Set(paydays.map((p) => p.id)), useToday())
  const [typed, setTyped] = useState(null)
  const text = typed ?? amountText(settings.usualPay, settings.currency)
  const { submit, saving, error, setError } = useSubmit()

  async function save(e) {
    e.preventDefault()
    const amount = readAmount(text, settings.currency, { optional: true })
    if (amount.error) return setError(amount.error)
    if (!(await submit(() => saveSettings({ usualPay: amount.value })))) return
    setTyped(null)
    showToast({ text: 'Saved' })
  }
  return (
    <Section title="Pay">
      <p>{next ? `Next payday: ${formatDay(next)}` : 'No fixed payday. Safe to spend covers the next 30 days.'}</p>
      <Button look="secondary" onClick={onSchedule}>Change pay schedule</Button>
      <form onSubmit={save} noValidate className="space-y-4">
        <MoneyInput label="Usual pay" hint="Filled in for you on payday. You can change it each time." currency={settings.currency} value={text} error={error} onChange={setTyped} />
        <Button type="submit" look="secondary" disabled={saving}>Save usual pay</Button>
      </form>
    </Section>
  )
}

function ResetSheet({ onClose }) {
  const [typed, setTyped] = useState('')
  const { submit, saving, error } = useSubmit()
  return (
    <Sheet title="Erase everything" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (typed === 'RESET') submit(resetAll) }} className="space-y-4">
        <p>This deletes every record, goal, bill, budget and setting from this device. It can't be undone without a backup file.</p>
        <ExportButton look="secondary" className="w-full">Export a backup first</ExportButton>
        <Field label="Type RESET to confirm" autoComplete="off" autoCapitalize="characters" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {error && <p role="alert" className="font-semibold text-alert">{error}</p>}
        <Button type="submit" look="danger" className="w-full" disabled={saving || typed !== 'RESET'}>Erase it all</Button>
      </form>
    </Sheet>
  )
}

export default function Settings() {
  const { settings, transactions } = useOwl()
  const money = useMoney()
  const { hash } = useLocation()
  const [sheet, setSheet] = useState(null)
  const [storage, setStorage] = useState(null)
  const cash = cashBalance(transactions)
  const close = () => setSheet(null)

  useEffect(() => {
    storageStatus().then(setStorage)
    if (hash === '#backup') document.getElementById('backup').scrollIntoView()
  }, [hash])

  return (
    <Page title="Settings">
      <div className="space-y-4">
        <Section title="Balance">
          <p>{cash === null ? "You haven't entered how much you have yet." : `Owllet shows ${money(cash)}, including savings.`}</p>
          <Button look="secondary" onClick={() => setSheet('balance')}>{cash === null ? 'Enter my balance' : 'Correct my balance'}</Button>
        </Section>

        <Section title="Backup" id="backup">
          <p>Your records are only on this device. {STORAGE[storage]}</p>
          <p className="font-semibold">{settings.lastExportAt ? `Last backup: ${formatFullDay(localDate(new Date(settings.lastExportAt)))}` : 'No backup yet'}</p>
          <div className="flex flex-wrap gap-2">
            <Button look="secondary" onClick={() => setSheet('restore')}>Restore a backup</Button>
            <ExportButton>Export a backup</ExportButton>
          </div>
          <p className="text-sm text-quiet">Anyone who has the file can read it, so keep it somewhere private.</p>
        </Section>

        <Pay onSchedule={() => setSheet('pay')} />

        <Section title="Budgets">
          <Field as="select" label="Budgets restart" value={settings.budgetPeriod} onChange={(e) => change({ budgetPeriod: e.target.value })}>
            <option value="monthly">Every month, on the 1st</option>
            <option value="weekly">Every week, on Monday</option>
          </Field>
          <Field as="select" label="Tell me when a budget reaches" value={settings.noticeAt} onChange={(e) => change({ noticeAt: Number(e.target.value) })}>
            {NOTICE.map((n) => <option key={n} value={n}>{n}%</option>)}
          </Field>
        </Section>

        <Section title="Appearance">
          <Choices legend="Theme" name="theme" options={THEMES} value={settings.theme} onChange={(theme) => change({ theme })} />
          <Choices legend="Diggy" name="diggy" options={DIGGY} value={settings.diggyMoves ? 'moves' : 'still'} onChange={(id) => change({ diggyMoves: id === 'moves' })} />
        </Section>

        <Names />

        <Section title="Start over">
          <Button look="danger" onClick={() => setSheet('reset')}>Erase everything</Button>
        </Section>
      </div>
      {sheet === 'balance' && <BalanceForm onClose={close} />}
      {sheet === 'restore' && <RestoreSheet onClose={close} />}
      {sheet === 'pay' && <PayScheduleForm onClose={close} />}
      {sheet === 'reset' && <ResetSheet onClose={close} />}
    </Page>
  )
}
