import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext } from 'react'
import { loadAll } from '../data/days.js'
import { formatAmount } from '../money/amount.js'

export const OwlData = createContext(null)
export const useOwl = () => useContext(OwlData)

export const useOwlQuery = () => useLiveQuery(loadAll)

export function useMoney() {
  const { currency } = useOwl().settings
  return (amount) => formatAmount(amount, currency)
}
