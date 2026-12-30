import { useEffect, useState } from 'react'
import { useClock } from './useToday.js'

const STARTS = { morning: 5, afternoon: 12, evening: 18 }

export const partOfDay = (hour) =>
  hour < STARTS.morning || hour >= STARTS.evening ? 'evening' : hour < STARTS.afternoon ? 'morning' : 'afternoon'

// The colors of the cards and of the forest. Dark cards always go with the evening forest.
export function appearanceFor(choice, part, deviceIsDark) {
  const dark = choice === 'dark' || (choice === 'system' && deviceIsDark) || (choice === 'time' && part === 'evening')
  if (dark) return { theme: 'dark', sky: 'evening' }
  return { theme: 'light', sky: part === 'morning' ? 'morning' : 'afternoon' }
}

const readPart = () => partOfDay(new Date().getHours())
function nextPart() {
  const now = new Date()
  const hour = Object.values(STARTS).find((start) => start > now.getHours()) ?? 24 + STARTS.morning
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour)
}
export const usePartOfDay = () => useClock(readPart, nextPart)

// Colors the page. Nothing is drawn again, so an open form is left alone.
export function useSky(choice) {
  const part = usePartOfDay()
  const [deviceIsDark, setDeviceIsDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    const device = matchMedia('(prefers-color-scheme: dark)')
    const update = () => setDeviceIsDark(device.matches)
    device.addEventListener('change', update)
    return () => device.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (choice) Object.assign(document.documentElement.dataset, appearanceFor(choice, part, deviceIsDark))
  }, [choice, part, deviceIsDark])
}
