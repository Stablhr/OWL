import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import TransactionForm from '../forms/TransactionForm.jsx'
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../money/categories.js'
import { addDays } from '../money/dates.js'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import Field from '../ui/Field.jsx'
import { formatFullDay, labelOf } from '../ui/format.js'
import { useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import { MONEY } from '../ui/Tabs.jsx'
import TransactionRow, { newestFirst, titleOf } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'

const PAGE = 100
const NONE = { search: '', type: '', category: '', from: '', to: '' }
const TYPES = [
  ['expense', 'Expenses'], ['income', 'Income'], ['refund', 'Refunds'], ['goal_in', 'Added to goals'],
  ['goal_out', 'Taken from goals'], ['balance_check', 'Balances entered'],
]
const CATEGORIES = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])]

export default function Transactions() {
  const { transactions, goals } = useOwl()
  const today = useToday()
  const [params] = useSearchParams() // a budget links here with its category and dates
  const [filters, setFilters] = useState({ ...NONE, ...Object.fromEntries(params) })
  const [showFilters, setShowFilters] = useState([...params].length > 0)
  const [limit, setLimit] = useState(PAGE)
  const [sheet, setSheet] = useState(null)

  const set = (changes) => {
    setFilters({ ...filters, ...changes })
    setLimit(PAGE)
  }
  const words = filters.search.trim().toLowerCase()
  const active = Object.values(filters).filter(Boolean).length
  const matches = (tx) =>
    (!filters.type || tx.type === filters.type) &&
    (!filters.category || tx.category === filters.category) &&
    (!filters.from || tx.date >= filters.from) &&
    (!filters.to || tx.date <= filters.to) &&
    (!words || `${titleOf(tx, goals)} ${labelOf(tx.category)} ${tx.note}`.toLowerCase().includes(words))
  const found = transactions.filter(matches).sort(newestFirst)
  const days = new Map()
  for (const tx of found.slice(0, limit)) days.set(tx.date, [...(days.get(tx.date) ?? []), tx])
  const dayName = (day) => (day === today ? 'Today' : day === addDays(today, -1) ? 'Yesterday' : formatFullDay(day))

  return (
    <Page title="List" tabs={MONEY} mood={transactions.length ? undefined : 'thinking'}>
      {!transactions.length ? (
        <EmptyState title="Nothing recorded yet" action={<Button onClick={() => setSheet({})}>Add your first expense</Button>}>
          Each expense you add keeps your safe to spend number true.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <div className="flex items-end gap-2">
            <Field type="search" label="Search" className="flex-1" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
            <Button look="secondary" className="min-h-12" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
              <SlidersHorizontal aria-hidden className="size-5" /> Filters
            </Button>
          </div>
          {showFilters && (
            <div className="grid grid-cols-2 gap-3">
              <Field as="select" label="Type" value={filters.type} onChange={(e) => set({ type: e.target.value })}>
                <option value="">All</option>
                {TYPES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </Field>
              <Field as="select" label="Category" value={filters.category} onChange={(e) => set({ category: e.target.value })}>
                <option value="">All</option>
                {CATEGORIES.map((id) => <option key={id} value={id}>{labelOf(id)}</option>)}
              </Field>
              <Field type="date" label="From" value={filters.from} onChange={(e) => set({ from: e.target.value })} />
              <Field type="date" label="To" value={filters.to} onChange={(e) => set({ to: e.target.value })} />
            </div>
          )}
          {active > 0 && (
            <div className="flex items-center justify-between gap-3">
              <p role="status">{found.length ? `${found.length} found` : 'Nothing matches'}</p>
              <Button look="quiet" onClick={() => set(NONE)}>Clear search and filters</Button>
            </div>
          )}
          {[...days].map(([day, rows]) => (
            <section key={day} aria-label={dayName(day)}>
              <h2 className="mb-1 px-1 font-semibold text-quiet">{dayName(day)}</h2>
              <ul className="divide-y divide-soft overflow-hidden rounded-2xl bg-card">
                {rows.map((tx) => <TransactionRow key={tx.id} tx={tx} onOpen={(tx) => setSheet({ tx })} />)}
              </ul>
            </section>
          ))}
          {found.length > limit && (
            <Button look="secondary" className="w-full" onClick={() => setLimit(limit + PAGE)}>Show more</Button>
          )}
        </div>
      )}
      {sheet && <TransactionForm tx={sheet.tx} onClose={() => setSheet(null)} />}
    </Page>
  )
}
