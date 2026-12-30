import { latestCheck } from '../money/ledger.js'
import { formatDay } from '../ui/format.js'
import { Toggle } from '../ui/Field.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'

export function mayBeIncluded(date, transactions, sameDay = false) {
  const check = latestCheck(transactions)
  return Boolean(check && date) && (date < check.date || (sameDay && date === check.date))
}

// Shown when a record may already be part of the balance the user last entered.
// `value` is undefined until the user touches it, which means "use the usual rule".
export default function IncludedToggle({ date, value, onChange, sameDay = false }) {
  const { transactions } = useOwl()
  const money = useMoney()
  if (!mayBeIncluded(date, transactions, sameDay)) return null
  const check = latestCheck(transactions)
  return (
    <Toggle
      label={`Already included in the ${money(check.amount)} you entered on ${formatDay(check.date)}`}
      hint="Switch this off if it should change your balance now."
      checked={value ?? date < check.date}
      onChange={onChange}
    />
  )
}
