import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import TransactionForm from '../forms/TransactionForm.jsx'
import { addMonths, monthOf } from '../money/calendar.js'
import { dayInMonth, isDate } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import { formatLongDay, formatMonth } from '../ui/format.js'
import MonthGrid, { inWords } from '../ui/MonthGrid.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import { MONEY } from '../ui/Tabs.jsx'
import TransactionRow, { newestFirst } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'

const Total = ({ label, value, saved, id }) => (
  <p data-testid={id} className={`flex flex-1 flex-wrap items-baseline justify-between gap-x-3 rounded-2xl bg-card px-4 py-2.5 ${saved ? 'text-(--saved)' : ''}`}>
    <span className="text-sm font-semibold">{label}</span>
    <b className="tabular">{value}</b>
  </p>
)

export default function Calendar() {
  const { transactions } = useOwl()
  const money = useMoney()
  const today = useToday()
  const [asked] = useSearchParams()
  const [picked, setPicked] = useState(() => (isDate(asked.get('day')) ? asked.get('day') : null)) // until a day is picked, it is today
  const [sheet, setSheet] = useState(null)

  const chosen = picked ?? today
  const month = chosen.slice(0, 7)
  const { days, spent, saved } = monthOf(transactions, month)
  const lastMonth = [today, ...transactions.map((tx) => tx.date)].reduce((a, b) => (a > b ? a : b)).slice(0, 7)
  const records = transactions.filter((tx) => tx.date === chosen).sort(newestFirst)
  const day = days.find((d) => d.date === chosen)

  const go = (n) => {
    const [year, number] = addMonths(month, n).split('-').map(Number)
    setPicked(dayInMonth(year, number, Number(chosen.slice(8))))
  }

  return (
    <Page wide title="Calendar" tabs={MONEY}>
      <div className="cards">
        <div className="space-y-4">
          <div className="flex items-center gap-1">
            <h2 aria-live="polite" className="min-w-0 flex-1 font-display text-2xl font-medium">{formatMonth(month)}</h2>
            {chosen !== today && <Button look="quiet" onClick={() => setPicked(null)}>Today</Button>}
            <Button look="quiet" className="px-2.5" aria-label="Previous month" onClick={() => go(-1)}><ChevronLeft aria-hidden /></Button>
            <Button look="quiet" className="px-2.5" aria-label="Next month" disabled={month >= lastMonth} onClick={() => go(1)}><ChevronRight aria-hidden /></Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Total id="month-spent" label={spent < 0 ? 'Back' : 'Spent'} value={money(Math.abs(spent))} />
            <Total id="month-saved" label={saved < 0 ? 'Moved back' : 'Saved'} value={money(Math.abs(saved))} saved={saved >= 0} />
          </div>

          <MonthGrid month={month} at={chosen} onMove={setPicked} />
        </div>

        <section aria-label="Chosen day" className="overflow-hidden rounded-2xl bg-card">
          <div className="px-4 pt-3 pb-2">
            <h2 className="text-lg font-bold">{formatLongDay(chosen)}</h2>
            <p className="text-quiet first-letter:uppercase">{inWords(day, money) || (records.length ? '' : 'Nothing recorded')}</p>
          </div>
          {records.length > 0 && (
            <ul className="divide-y divide-soft border-t border-soft">
              {records.map((tx) => <TransactionRow key={tx.id} tx={tx} onOpen={(tx) => setSheet({ tx })} />)}
            </ul>
          )}
          {chosen <= today && <div className="p-4 pt-2"><Button look="secondary" className="w-full" onClick={() => setSheet({ date: chosen })}>Add for this day</Button></div>}
        </section>
      </div>
      {sheet && <TransactionForm {...sheet} onClose={() => setSheet(null)} />}
    </Page>
  )
}
