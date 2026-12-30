import { useEffect, useState } from 'react'
import { messageFor } from './messages.js'

let show = () => {}
export const showToast = (toast) => show({ ...toast, key: Date.now() + Math.random() })

export function ToastHost() {
  const [toast, setToast] = useState(null)

  useEffect(() => {
    show = setToast
    return () => (show = () => {})
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [toast])

  async function undo() {
    const { undo } = toast
    setToast(null)
    try {
      await undo()
      showToast({ text: 'Restored' })
    } catch (e) {
      showToast({ text: messageFor(e.code) })
    }
  }

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 md:bottom-8">
      {toast && (
        <div key={toast.key} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-[#173b2a] py-2 pr-2 pl-4 text-[#f7f0d9] shadow-lg ring-1 ring-[#6f8f7c]">
          <span className="py-2">{toast.text}</span>
          {toast.undo && (
            <button type="button" onClick={undo} className="min-h-11 rounded-lg px-3 font-bold text-lime underline underline-offset-4">Undo</button>
          )}
        </div>
      )}
    </div>
  )
}
