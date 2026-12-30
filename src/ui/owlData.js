import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext } from 'react'
import { db } from '../data/db.js'
import { getSettings } from '../data/settings.js'
import { formatAmount } from '../money/amount.js'

export const OwlData = createContext(null)
export const useOwl = () => useContext(OwlData)

export const useOwlQuery = () =>
  useLiveQuery(async () => {
    const [transactions, goals, bills, budgets, paydays, settings] = await Promise.all([
      db.transactions.toArray(), db.goals.toArray(), db.bills.toArray(), db.budgets.toArray(),
      db.paydays.toArray(), getSettings(),
    ])
    return { transactions, goals, bills, budgets, paydays, settings }
  })

export const useOwlName = () => useOwl().settings.owlName || 'Owllet'

export function useMoney() {
  const { currency } = useOwl().settings
  return (amount) => formatAmount(amount, currency)
}
