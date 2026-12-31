import { useSyncExternalStore } from 'react'

const computer = matchMedia('(min-width: 64rem)')
const listen = (tell) => {
  computer.addEventListener('change', tell)
  return () => computer.removeEventListener('change', tell)
}

// True on a screen wide enough for the website view. The same width as Tailwind's `lg:`.
export const useWide = () => useSyncExternalStore(listen, () => computer.matches)
