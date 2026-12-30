import { useEffect, useState } from 'react'
import { addDays, localDate } from '../money/dates.js'

export function useToday() {
  const [today, setToday] = useState(() => localDate())

  useEffect(() => {
    const refresh = () => setToday(localDate())
    const midnight = new Date(`${addDays(today, 1)}T00:00:00`)
    const timer = setTimeout(refresh, midnight - Date.now() + 500)
    // Phones pause timers while the app is in the background.
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [today])

  return today
}
