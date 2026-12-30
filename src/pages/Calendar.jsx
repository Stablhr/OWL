import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef, useState } from 'react'
import TransactionForm from '../forms/TransactionForm.jsx'
import { addMonths, monthOf } from '../money/calendar.js'
import { addDays, dayInMonth } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import { formatDayName, formatLongDay, formatMonth, shortAmount } from '../ui/format.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import { MONEY } from '../ui/Tabs.jsx'
import TransactionRow, { newestFirst } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

const inWords = ({ spent, saved }, money) =>
  [
    spent > 0 && `spent ${money(spent)}`, spent < 0 && `${money(-spent)} back`,
    saved > 0 && `saved ${money(saved)}`, saved < 0 && `${money(-saved)} moved back from goals`,
  ].filter(Boolean).join(', ')

function Day({ day, isToday, isFuture, isChosen, hasRecords, onChoose }) {
  const money = useMoney()
  const { currency } = useOwl().settings
  const { date, spent, saved } = day
  const words = inWords(day, money) || (hasRecords ? 'has records' : 'nothing recorded')
  return (
    <button
      type="button" data-day={date} tabIndex={isChosen ? 0 : -1}
      aria-pressed={isChosen} aria-current={isToday ? 'date' : undefined} onClick={() => onChoose(date)}
      className="flex min-h-15 w-full flex-col items-center rounded-xl pt-1 pb-1.5 text-[0.6875rem] leading-tight max-[359px]:text-[0.5938rem] font-semibold aria-pressed:bg-card aria-pressed:ring-2 aria-pressed:ring-action"
    >
      <span className="sr-only">{formatDayName(date)}, {words}</span>
      <span aria-hidden className={`mb-0.5 grid size-7 max-w-full place-items-center rounded-full text-sm font-bold ${isToday ? 'bg-gold text-[#173b2a]' : saved > 0 ? 'bg-(--mark)' : isFuture ? 'text-quiet' : ''}`}>
        {Number(date.slice(8))}
      </span>
      {spent !== 0 && <span aria-hidden className="tabular max-w-full wrap-anywhere">{shortAmount(Math.abs(spent), currency)}{spent < 0 && ' back'}</span>}
      {saved > 0 && <span aria-hidden className="tabular max-w-full font-bold wrap-anywhere text-(--saved)">+{shortAmount(saved, currency)}</span>}
    </button>
  )
}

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
  const grid = useRef(null)
  const [picked, setPicked] = useState(null) // until a day is picked, it is today
  const [sheet, setSheet] = useState(null)

  const chosen = picked ?? today
  const month = chosen.slice(0, 7)
  const { days, blanks, spent, saved } = monthOf(transactions, month)
  const cells = [...Array(blanks).fill(null), ...days]
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => Array.from({ length: 7 }, (_, j) => cells[i * 7 + j]))
  const recordDays = new Set(transactions.map((tx) => tx.date))
  const lastMonth = [today, ...recordDays].reduce((a, b) => (a > b ? a : b)).slice(0, 7)
  const records = transactions.filter((tx) => tx.date === chosen).sort(newestFirst)
  const day = days.find((d) => d.date === chosen)

  const go = (n) => {
    const [year, number] = addMonths(month, n).split('-').map(Number)
    setPicked(dayInMonth(year, number, Number(chosen.slice(8))))
  }
  function onKeyDown(e) {
    const next = STEPS[e.key] && addDays(chosen, STEPS[e.key])
    if (!next) return
    e.preventDefault()
    if (next.slice(0, 7) !== month) return
    setPicked(next)
    grid.current.querySelector(`[data-day="${next}"]`).focus()
  }

  return (
    <Page title="Calendar" tabs={MONEY}>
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

        <div ref={grid} role="grid" aria-label={formatMonth(month)} onKeyDown={onKeyDown} className="-mx-2">
          <div role="row" className="grid grid-cols-7 text-center text-sm font-semibold text-quiet">
            {WEEK.map((name) => <span key={name} role="columnheader" aria-label={name}>{name[0]}</span>)}
          </div>
          {weeks.map((week, i) => (
            <div key={i} role="row" className="grid grid-cols-7">
              {week.map((day, j) => (
                <div key={j} role="gridcell" className="min-w-0">
                  {day && <Day day={day} isToday={day.date === today} isFuture={day.date > today} isChosen={day.date === chosen} hasRecords={recordDays.has(day.date)} onChoose={setPicked} />}
                </div>
              ))}
            </div>
          ))}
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
