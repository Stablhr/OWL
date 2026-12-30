import { latestCheck } from '../money/ledger.js'
import { formatDay } from '../ui/format.js'
import { Toggle } from '../ui/Field.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'

// Shown when a record may already be part of the balance the user last entered.
// `value` is undefined until the user touches it, which means "use the usual rule".
export default function IncludedToggle({ date, value, onChange, sameDay = false }) {
  const { transactions } = useOwl()
  const money = useMoney()
  const check = latestCheck(transactions)
  if (!check || !date || date > check.date || (date === check.date && !sameDay)) return null
  return (
    <Toggle
      label={`Already included in the ${money(check.amount)} you entered on ${formatDay(check.date)}`}
      hint="Switch this off if it should change your balance now."
      checked={value ?? date < check.date}
      onChange={onChange}
    />
  )
}
