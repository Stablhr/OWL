import { useRef } from 'react'
import { monthOf } from '../money/calendar.js'
import { addDays } from '../money/dates.js'
import { formatDayName, formatMonth, shortAmount } from './format.js'
import { useMoney, useOwl } from './owlData.js'
import { useToday } from './useToday.js'

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

export const inWords = ({ spent, saved }, money) =>
  [
    spent > 0 && `spent ${money(spent)}`, spent < 0 && `${money(-spent)} back`,
    saved > 0 && `saved ${money(saved)}`, saved < 0 && `${money(-saved)} moved back from goals`,
  ].filter(Boolean).join(', ')

function Day({ day, isToday, isFuture, isFocus, isChosen, hasRecords, onChoose }) {
  const money = useMoney()
  const { currency } = useOwl().settings
  const { date, spent, saved } = day
  const words = inWords(day, money) || (hasRecords ? 'has records' : 'nothing recorded')
  return (
    <button
      type="button" data-day={date} tabIndex={isFocus ? 0 : -1}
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

// A month of days. `at` is the day that takes the keyboard's focus, and arrow keys move it with `onMove`.
// It is also the chosen day, unless `onOpen` is given: then no day is chosen, and pressing one opens it.
export default function MonthGrid({ month, at, onMove, onOpen }) {
  const { transactions } = useOwl()
  const today = useToday()
  const grid = useRef(null)
  const { days, blanks } = monthOf(transactions, month)
  const cells = [...Array(blanks).fill(null), ...days]
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => Array.from({ length: 7 }, (_, j) => cells[i * 7 + j]))
  const recordDays = new Set(transactions.map((tx) => tx.date))

  function onKeyDown(e) {
    const next = STEPS[e.key] && addDays(at, STEPS[e.key])
    if (!next) return
    e.preventDefault()
    if (next.slice(0, 7) !== month) return
    onMove(next)
    grid.current.querySelector(`[data-day="${next}"]`).focus()
  }

  return (
    <div ref={grid} role="grid" aria-label={formatMonth(month)} onKeyDown={onKeyDown} className="-mx-2">
      <div role="row" className="grid grid-cols-7 text-center text-sm font-semibold text-quiet">
        {WEEK.map((name) => <span key={name} role="columnheader" aria-label={name}>{name[0]}</span>)}
      </div>
      {weeks.map((week, i) => (
        <div key={i} role="row" className="grid grid-cols-7">
          {week.map((day, j) => (
            <div key={j} role="gridcell" className="min-w-0">
              {day && <Day day={day} isToday={day.date === today} isFuture={day.date > today} isFocus={day.date === at} isChosen={onOpen ? undefined : day.date === at} hasRecords={recordDays.has(day.date)} onChoose={onOpen ?? onMove} />}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
