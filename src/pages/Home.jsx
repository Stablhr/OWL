import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { backupDue } from '../data/backup.js'
import { saveSettings } from '../data/settings.js'
import ForestScene from '../forest/ForestScene.jsx'
import QuestCard from '../forest/QuestCard.jsx'
import { linesFor } from '../forest/speech.js'
import { byPriority } from '../forest/trees.js'
import BalanceForm from '../forms/BalanceForm.jsx'
import { PayBillSheet } from '../forms/BillSheets.jsx'
import BudgetForm from '../forms/BudgetForm.jsx'
import GoalForm from '../forms/GoalForm.jsx'
import GoalMoveForm from '../forms/GoalMoveForm.jsx'
import TransactionForm from '../forms/TransactionForm.jsx'
import { budgetUsage, homeBudget } from '../money/budgets.js'
import { addDays, periodRange } from '../money/dates.js'
import { goalBalance, periodTotals } from '../money/ledger.js'
import { safeToSpend, unpaidBills } from '../money/safeToSpend.js'
import { unansweredPaydays } from '../money/schedule.js'
import { moodFor } from '../owl/mood.js'
import Button from '../ui/Button.jsx'
import { formatDay, formatMonth, labelOf } from '../ui/format.js'
import MonthGrid from '../ui/MonthGrid.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import PaydayPrompt from '../ui/PaydayPrompt.jsx'
import Progress from '../ui/Progress.jsx'
import SafeToSpend from '../ui/SafeToSpend.jsx'
import { usePartOfDay } from '../ui/sky.js'
import TransactionRow, { newestFirst } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'
import { useWide } from '../ui/useWide.js'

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
  const part = usePartOfDay()
  const navigate = useNavigate()
  const [sheet, setSheet] = useState(null)
  const [day, setDay] = useState(null)
  const wide = useWide()
  const [received, setReceived] = useState(null)
  const { transactions, goals, bills, budgets, paydays, settings } = data

  const result = safeToSpend({ ...data, today })
  const range = periodRange(settings.budgetPeriod, today)
  const periodName = settings.budgetPeriod === 'weekly' ? 'this week' : 'this month'
  const totals = periodTotals(transactions, range)
  const budget = homeBudget(budgetUsage(transactions, budgets, range, settings.noticeAt))
  const [nextBill] = unpaidBills(bills, transactions, addDays(today, 31))
  const goal = goals.filter((g) => g.status === 'active').sort(byPriority)[0]
  const saved = goal && goalBalance(transactions, goal.id)
  const [payday] = unansweredPaydays(settings.paySchedules, new Set(paydays.map((p) => p.id)), today)
  const recent = transactions.toSorted(newestFirst).slice(0, 5)
  const mood = moodFor({
    shortfall: result?.amount < 0,
    budgetLevel: budget?.level,
  })

  // Each quest opens what completes it.
  const start = ({ kind, id, dueDate }) => ({
    record: () => setSheet({ add: true }),
    payday: () => document.getElementById('payday').focus(),
    bill: () => setSheet({ pay: bills.find((b) => b.id === id), dueDate }),
    start: () => setSheet({ balance: true }),
    check: () => setSheet({ balance: true }),
    plant: () => setSheet({ plant: true }),
    water: () => {
      const goal = goals.find((g) => g.id === id && g.status === 'active')
      if (goal) setSheet({ water: goal })
      else navigate('/goals')
    },
    backup: () => navigate('/settings#backup'),
    budget: () => setSheet({ budget: true }),
  })[kind]()
  const close = () => setSheet(null)
  const month = today.slice(0, 7)
  const asksPayday = payday && settings.paydaySnoozedOn !== today
  const choosing = !data.days.find(({ id }) => id === today)?.quests // today's quests are about to appear
  const asks = asksPayday || received !== null || choosing || data.forest.quests.length > 0

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <ForestScene
          greeting={`Good ${part}${settings.nickname && `, ${settings.nickname}`}`}
          lines={linesFor(data, { ...data.forest, money })} mood={mood} onPlant={() => setSheet({ plant: true })}
        />
      </div>
      <div className="relative -mt-8 space-y-4 lg:mt-0 lg:flex lg:flex-col">
        <SafeToSpend result={result} onEnterBalance={() => setSheet({ balance: true })} />
        {result?.cash < 0 && (
          <section className="space-y-2 rounded-2xl bg-card p-4">
            <p>Your recorded balance is below zero, so something may be missing.</p>
            <Button look="secondary" onClick={() => setSheet({ balance: true })}>Correct my balance</Button>
          </section>
        )}
      </div>

      {wide && (
        <section aria-label="This month" className={`rounded-2xl bg-card p-4 ${asks ? '' : 'col-span-full'}`}>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-4">
            <h2 className="flex-1 font-display text-xl font-medium">{formatMonth(month)}</h2>
            <p className="flex items-center gap-1.5 text-sm font-semibold"><span aria-hidden className="size-2.5 rounded-full bg-ink" />spent</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold"><span aria-hidden className="size-2.5 rounded-full bg-(--saved)" />saved</p>
          </div>
          <MonthGrid month={month} at={day?.startsWith(month) ? day : today} onMove={setDay} onOpen={(day) => navigate(`/calendar?day=${day}`)} />
        </section>
      )}
      {asks && (
        <div className="space-y-4">
          {asksPayday && (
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

          <QuestCard quests={data.forest.quests} points={data.forest.points.today} today={today} onStart={start} />
        </div>
      )}

      <div className={`space-y-4 ${recent.length ? '' : 'col-span-full'}`}>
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
      </div>
      {recent.length > 0 && (
        <section aria-labelledby="recent">
          <h2 id="recent" className="mb-2 font-display text-xl font-medium">Recent</h2>
          <ul className="divide-y divide-soft overflow-hidden rounded-2xl bg-card">
            {recent.map((tx) => <TransactionRow key={tx.id} tx={tx} showDay onOpen={(tx) => setSheet({ tx })} />)}
          </ul>
        </section>
      )}

      {sheet?.plant && <GoalForm onClose={close} />}
      {sheet?.balance && <BalanceForm onClose={close} />}
      {(sheet?.tx || sheet?.add) && <TransactionForm tx={sheet.tx} onClose={close} />}
      {sheet?.pay && <PayBillSheet bill={sheet.pay} dueDate={sheet.dueDate} onClose={close} />}
      {sheet?.water && <GoalMoveForm goal={sheet.water} adding onClose={close} />}
      {sheet?.budget && <BudgetForm onClose={close} />}
    </div>
  )
}
