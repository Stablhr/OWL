import { safeToSpend } from '../money/safeToSpend.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import { useToday } from '../ui/useToday.js'

// Setting money aside may leave too little until payday. Owllet says so but allows it.
export default function GoalWarning({ amount }) {
  const data = useOwl()
  const money = useMoney()
  const safe = safeToSpend({ ...data, today: useToday() })
  if (!safe || !amount || amount > safe.cash - safe.setAside || amount <= safe.amount) return null
  return (
    <p role="status" className="font-semibold">
      You can do this, but you would be {money(amount - safe.amount)} short {safe.basis === 'payday' ? 'until payday' : 'for the next 30 days'}.
    </p>
  )
}
