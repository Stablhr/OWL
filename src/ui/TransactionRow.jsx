import { formatDay, labelOf } from './format.js'
import { useMoney, useOwl } from './owlData.js'

const SIGN = { income: '+', refund: '+', expense: '-' }

export function titleOf(tx, goals) {
  const goal = goals.find((g) => g.id === tx.goalId)?.name
  if (tx.type === 'balance_check') return 'Balance entered'
  if (tx.type === 'goal_in') return `Added to ${goal}`
  if (tx.type === 'goal_out') return tx.pairId ? `Paid from ${goal}` : `Moved back from ${goal}`
  return tx.description || labelOf(tx.category)
}

const detailOf = (tx) =>
  tx.type === 'refund' ? `Refund, ${labelOf(tx.category)}` : tx.description ? labelOf(tx.category) : ''

export default function TransactionRow({ tx, onOpen, showDay }) {
  const money = useMoney()
  const { goals } = useOwl()
  const detail = [detailOf(tx), showDay && formatDay(tx.date)].filter(Boolean).join(', ')
  return (
    <li>
      <button type="button" onClick={() => onOpen(tx)} className="flex min-h-14 w-full items-center justify-between gap-4 px-4 py-2 text-left active:bg-soft">
        <span className="min-w-0">
          <span className="block truncate font-semibold">{titleOf(tx, goals)}</span>
          {detail && <span className="block text-sm text-quiet">{detail}</span>}
        </span>
        <span className="tabular shrink-0 font-semibold">{SIGN[tx.type]}{money(tx.amount)}</span>
      </button>
    </li>
  )
}

export const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
