import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { skipBill, unskipBill } from '../data/bills.js'
import { EditBillSheet, PayBillSheet } from '../forms/BillSheets.jsx'
import BudgetForm, { budgetName } from '../forms/BudgetForm.jsx'
import { budgetUsage } from '../money/budgets.js'
import { addDays, periodRange } from '../money/dates.js'
import { paidDueDates } from '../money/ledger.js'
import { unpaidDueDates } from '../money/schedule.js'
import { EXPENSE_CATEGORIES } from '../money/categories.js'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { isDoubleTap } from '../ui/doubleTap.js'
import { formatDay, formatFullDay } from '../ui/format.js'
import { messageFor } from '../ui/messages.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import Progress from '../ui/Progress.jsx'
import { showToast } from '../ui/Toast.jsx'
import { useToday } from '../ui/useToday.js'

const TONE = { ok: 'leaf', near: 'gold', over: 'alert' }

function Budget({ usage, range, onEdit }) {
  const money = useMoney()
  const { id, spent, limit, left, percent, level } = usage
  const name = budgetName(id)
  const restart = formatDay(addDays(range.end, 1))
  const words = {
    ok: `${money(left)} left until ${formatDay(range.end)}.`,
    near: `Nearly used. ${money(left)} left until ${formatDay(range.end)}.`,
    over: left < 0 ? `${money(-left)} over. A new budget starts ${restart}.` : `All used. A new budget starts ${restart}.`,
  }[level]
  const query = new URLSearchParams({ ...(id !== 'overall' && { category: id }), type: 'expense', from: range.start, to: range.end })

  return (
    <article aria-label={name} className="space-y-2 rounded-2xl bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{name}</h2>
        <Button look="quiet" className="-mr-3" onClick={onEdit}>Edit</Button>
      </div>
      <div className="tabular flex items-baseline justify-between gap-3">
        <span className="font-semibold">{money(spent)} of {money(limit)}</span>
        <span>{percent}% used</span>
      </div>
      <Progress percent={percent} tone={TONE[level]} />
      <p className={level === 'ok' ? 'text-quiet' : 'font-semibold'}>{words}</p>
      {level !== 'ok' && (
        <Link to={`/transactions?${query}`} className="inline-flex min-h-11 items-center font-semibold underline decoration-line underline-offset-4">
          Review {id === 'overall' ? 'your' : name} spending
        </Link>
      )}
    </article>
  )
}

function Budgets() {
  const { transactions, budgets, settings } = useOwl()
  const range = periodRange(settings.budgetPeriod, useToday())
  const [sheet, setSheet] = useState(null)
  const usage = budgetUsage(transactions, budgets, range, settings.noticeAt)
    .sort((a, b) => (b.id === 'overall') - (a.id === 'overall') || b.percent - a.percent)
  const add = <Button look={usage.length ? 'secondary' : 'primary'} className={usage.length ? 'w-full' : ''} onClick={() => setSheet({})}>Add a budget</Button>

  return (
    <>
      {usage.length === 0 && (
        <EmptyState title="Budgets are optional" action={add}>Set a limit for all spending, or only for the categories you want to watch.</EmptyState>
      )}
      {usage.length > 0 && usage.length <= EXPENSE_CATEGORIES.length && add}
      {usage.map((item) => <Budget key={item.id} usage={item} range={range} onEdit={() => setSheet({ budget: item })} />)}
      {sheet && <BudgetForm budget={sheet.budget} onClose={() => setSheet(null)} />}
    </>
  )
}

function Bill({ bill, dates, onPay, onEdit }) {
  const money = useMoney()
  const today = useToday()
  const [due, after] = dates
  const day = (d) => (d.slice(0, 4) === today.slice(0, 4) ? formatDay(d) : formatFullDay(d))

  async function skip() {
    if (isDoubleTap()) return
    try {
      await skipBill(bill.id, due)
      showToast({ text: `Skipped ${bill.name} for ${day(due)}`, act: 'pick', undo: () => unskipBill(bill.id, due) })
    } catch (e) {
      showToast({ text: messageFor(e.code), act: 'oops' })
    }
  }

  return (
    <article aria-label={bill.name} className="space-y-2 rounded-2xl bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-lg font-bold break-words">{bill.name}</h2>
        <span className="tabular font-semibold">{money(bill.amount)}</span>
      </div>
      <p className={due < today ? 'font-semibold' : 'text-quiet'}>
        {due < today ? 'was due' : 'due'} {day(due)}{after && `, then ${day(after)}`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onPay(due)}>Paid</Button>
        <Button look="secondary" onClick={skip}>Skip this one</Button>
        <Button look="quiet" onClick={onEdit}>Edit</Button>
      </div>
    </article>
  )
}

function Bills() {
  const { bills, transactions } = useOwl()
  const today = useToday()
  const [sheet, setSheet] = useState(null)
  const upcoming = bills
    .map((bill) => ({ bill, dates: unpaidDueDates(bill, paidDueDates(transactions, bill.id), addDays(today, 800)) }))
    .filter(({ dates }) => dates.length)
    .sort((a, b) => a.dates[0].localeCompare(b.dates[0]))
  const add = <Button look={upcoming.length ? 'secondary' : 'primary'} className={upcoming.length ? 'w-full' : ''} onClick={() => setSheet({ edit: true })}>Add a bill</Button>

  return (
    <>
      {upcoming.length ? add : (
        <EmptyState title="No bills coming up" action={add}>Add rent, internet or a subscription, and Owllet keeps that money out of what is safe to spend.</EmptyState>
      )}
      {upcoming.map(({ bill, dates }) => (
        <Bill key={bill.id} bill={bill} dates={dates} onPay={(dueDate) => setSheet({ pay: bill, dueDate })} onEdit={() => setSheet({ edit: true, bill })} />
      ))}
      {sheet?.pay && <PayBillSheet bill={sheet.pay} dueDate={sheet.dueDate} onClose={() => setSheet(null)} />}
      {sheet?.edit && <EditBillSheet bill={sheet.bill} onClose={() => setSheet(null)} />}
    </>
  )
}

const tab = 'flex min-h-11 flex-1 items-center justify-center rounded-xl font-semibold aria-[current=page]:bg-action aria-[current=page]:text-on-action'

export default function Plan() {
  const [params] = useSearchParams()
  const showBills = params.get('tab') === 'bills'
  return (
    <Page title="Plan">
      <nav aria-label="Plan sections" className="mb-4 flex gap-1 rounded-2xl bg-card p-1">
        <Link to="/plan" className={tab} aria-current={showBills ? undefined : 'page'}>Budget</Link>
        <Link to="/plan?tab=bills" className={tab} aria-current={showBills ? 'page' : undefined}>Bills</Link>
      </nav>
      <div className="space-y-4">{showBills ? <Bills /> : <Budgets />}</div>
    </Page>
  )
}
