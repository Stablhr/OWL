import { useEffect, useState } from 'react'
import Button from '../ui/Button.jsx'

let registration
const listeners = new Set()

function watch(worker) {
  worker?.addEventListener('statechange', () => {
    // With no controller this is the first install, not an update.
    if (worker.state === 'installed' && navigator.serviceWorker.controller) listeners.forEach((tell) => tell())
  })
}

export async function registerWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  try {
    registration = await navigator.serviceWorker.register('/sw.js')
    watch(registration.installing)
    registration.addEventListener('updatefound', () => watch(registration.installing))
    if (registration.waiting && navigator.serviceWorker.controller) listeners.forEach((tell) => tell())
    // An installed app can stay open for days, so look again each time it comes back.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) registration.update().catch(() => {})
    })
  } catch (e) {
    console.error('Offline use is not available:', e)
  }
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

// Forms open as modal dialogs, which block this button, so an update can never interrupt one.
export default function UpdatePrompt() {
  const online = useOnline()
  const [ready, setReady] = useState(() => Boolean(registration?.waiting))

  useEffect(() => {
    const tell = () => setReady(true)
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, [])

  function update() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    registration.waiting?.postMessage({ type: 'SKIP_WAITING' })
  }

  return (
    <div role="status" className="space-y-2 pr-12 pb-[max(1rem,env(safe-area-inset-top))] empty:hidden">
      {!online && <p className="mb-3 inline-block rounded-lg bg-card px-3 py-1.5 text-sm font-semibold">Offline, still saving on this device</p>}
      {ready && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl bg-card py-2 pr-2 pl-4">
          <span className="font-semibold">Update ready</span>
          <Button onClick={update}>Update now</Button>
        </div>
      )}
    </div>
  )
}
