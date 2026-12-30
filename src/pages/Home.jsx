import { useState } from 'react'
import { Link } from 'react-router'
import { backupDue } from '../data/backup.js'
import { saveSettings } from '../data/settings.js'
import BalanceForm from '../forms/BalanceForm.jsx'
import TransactionForm from '../forms/TransactionForm.jsx'
import { budgetUsage, homeBudget } from '../money/budgets.js'
import { addDays, periodRange } from '../money/dates.js'
import { goalBalance, periodTotals } from '../money/ledger.js'
import { safeToSpend, unpaidBills } from '../money/safeToSpend.js'
import { unansweredPaydays } from '../money/schedule.js'
import { moodFor } from '../owl/mood.js'
import Owl from '../owl/Owl.jsx'
import Button from '../ui/Button.jsx'
import { formatDay, formatLongDay, labelOf } from '../ui/format.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import PaydayPrompt from '../ui/PaydayPrompt.jsx'
import Progress from '../ui/Progress.jsx'
import SafeToSpend from '../ui/SafeToSpend.jsx'
import TransactionRow, { newestFirst } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'

const PRIORITY = { high: 0, normal: 1, low: 2 }
const JUST_SAVED = 8000

const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening')

const Line = ({ to, label, value, children }) => (
  <Link to={to} className="block min-h-14 px-4 py-3 active:bg-soft">
    <span className="flex items-baseline justify-between gap-4">
      <span className="min-w-0"><b>{label}</b></span>
      <span className="tabular shrink-0 text-right font-semibold">{value}</span>
    </span>
    {children}
  </Link>
)

export default function Home() {
  const data = useOwl()
  const money = useMoney()
  const today = useToday()
  const [sheet, setSheet] = useState(null)
  const [received, setReceived] = useState(null)
  const { transactions, goals, bills, budgets, paydays, settings } = data

  const result = safeToSpend({ ...data, today })
  const range = periodRange(settings.budgetPeriod, today)
  const periodName = settings.budgetPeriod === 'weekly' ? 'this week' : 'this month'
  const totals = periodTotals(transactions, range)
  const budget = homeBudget(budgetUsage(transactions, budgets, range, settings.noticeAt))
  const [nextBill] = unpaidBills(bills, transactions, addDays(today, 31))
  const goal = goals.filter((g) => g.status === 'active').sort((a, b) => PRIORITY[a.priority] - PRIORITY[b.priority])[0]
  const saved = goal && goalBalance(transactions, goal.id)
  const [payday] = unansweredPaydays(settings.paySchedules, new Set(paydays.map((p) => p.id)), today)
  const recent = transactions.toSorted(newestFirst).slice(0, 5)
  const mood = moodFor({
    justSaved: Date.now() - (settings.lastChangeAt ?? 0) < JUST_SAVED,
    shortfall: result?.amount < 0,
    budgetLevel: budget?.level,
  })

  return (
    <div className="space-y-4">
      <header className="relative flex min-h-32 items-end pr-40 pb-4">
        <div>
          <h1 className="font-display text-3xl leading-tight font-medium">
            {greeting(new Date().getHours())}{settings.nickname && `, ${settings.nickname}`}
          </h1>
          <p className="text-quiet">{formatLongDay(today)}</p>
        </div>
        <Owl mood={mood} size={104} className="absolute right-12 -bottom-5 z-1" />
      </header>

      <SafeToSpend result={result} onEnterBalance={() => setSheet({ balance: true })} />

      {result?.cash < 0 && (
        <section className="space-y-2 rounded-2xl bg-card p-4">
          <p>Your recorded balance is below zero, so something may be missing.</p>
          <Button look="secondary" onClick={() => setSheet({ balance: true })}>Correct my balance</Button>
        </section>
      )}

      {payday && settings.paydaySnoozedOn !== today && (
        <PaydayPrompt key={payday} payday={payday} today={today} onReceived={setReceived} />
      )}
      {received !== null && (
        <section className="space-y-2 rounded-2xl bg-card p-4">
          <p><b>{money(received)} recorded.</b> Want to set some aside for a goal before you spend it?</p>
          <div className="flex gap-2">
            <Link to="/goals" className="inline-flex min-h-11 items-center rounded-xl bg-action px-4 font-semibold text-on-action">Choose a goal</Link>
            <Button look="quiet" onClick={() => setReceived(null)}>Not now</Button>
          </div>
        </section>
      )}

      <section aria-label="Overview" className="divide-y divide-soft overflow-hidden rounded-2xl bg-card">
        <Line to="/transactions" label={`In ${periodName}`} value={money(totals.income)} />
        <Line to="/transactions" label={`Out ${periodName}`} value={money(totals.spent)}>
          {totals.fromGoals > 0 && <span className="text-sm text-quiet">includes {money(totals.fromGoals)} from goals</span>}
        </Line>
        {nextBill && (
          <Line to="/plan?tab=bills" label={nextBill.name} value={money(nextBill.amount)}>
            <span className="text-sm text-quiet">{nextBill.dueDate < today ? 'was due' : 'due'} {formatDay(nextBill.dueDate)}</span>
          </Line>
        )}
        {goal && (
          <Line to="/goals" label={goal.name} value={goal.target ? `${money(saved)} of ${money(goal.target)}` : money(saved)}>
            {goal.target && <span className="mt-2 block"><Progress percent={(saved / goal.target) * 100} /></span>}
          </Line>
        )}
        {budget && (
          <Line to="/plan" label={budget.id === 'overall' ? 'Budget' : `${labelOf(budget.id)} budget`} value={`${budget.percent}% used`}>
            <span className="mt-2 block"><Progress percent={budget.percent} tone={budget.level === 'over' ? 'alert' : budget.level === 'near' ? 'gold' : 'leaf'} /></span>
            <span className="mt-1 block text-sm text-quiet">
              {budget.left >= 0 ? `${money(budget.left)} left` : `${money(-budget.left)} over`}
              {budget.id !== 'overall' && ` for ${labelOf(budget.id)}`} {periodName}
            </span>
          </Line>
        )}
      </section>

      {backupDue({ settings, today }) && (
        <section className="space-y-2 rounded-2xl bg-card p-4">
          <h2 className="font-bold">Back up your records</h2>
          <p>They are saved only on this device. A backup file lets you get them back if it is lost.</p>
          <div className="flex gap-2">
            <Link to="/settings#backup" className="inline-flex min-h-11 items-center rounded-xl bg-action px-4 font-semibold text-on-action">Back up now</Link>
            <Button look="quiet" onClick={() => saveSettings({ backupSnoozedUntil: addDays(today, 7) })}>Later</Button>
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="recent">
          <h2 id="recent" className="mb-2 font-display text-xl font-medium">Recent</h2>
          <ul className="divide-y divide-soft overflow-hidden rounded-2xl bg-card">
            {recent.map((tx) => <TransactionRow key={tx.id} tx={tx} showDay onOpen={(tx) => setSheet({ tx })} />)}
          </ul>
        </section>
      )}

      {sheet?.balance && <BalanceForm onClose={() => setSheet(null)} />}
      {sheet?.tx && <TransactionForm tx={sheet.tx} onClose={() => setSheet(null)} />}
    </div>
  )
}
