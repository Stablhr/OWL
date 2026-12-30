import { useEffect, useState } from 'react'
import { addDays, localDate } from '../money/dates.js'

// A value read from the clock. `nextChange` gives the time it will next be different.
export function useClock(read, nextChange) {
  const [value, setValue] = useState(read)

  useEffect(() => {
    const refresh = () => setValue(read())
    const timer = setTimeout(refresh, nextChange(value) - Date.now() + 500)
    // Phones pause timers while the app is in the background.
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [value, read, nextChange])

  return value
}

const readToday = () => localDate()
const midnight = (today) => new Date(`${addDays(today, 1)}T00:00:00`)

export const useToday = () => useClock(readToday, midnight)
