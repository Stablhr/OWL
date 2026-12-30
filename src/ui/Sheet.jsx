import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import Owl from '../owl/Owl.jsx'
import Button from './Button.jsx'

let sheets = 0
const watchers = new Set()
const count = (change) => {
  sheets += change
  watchers.forEach((tell) => tell())
}
const watch = (tell) => {
  watchers.add(tell)
  return () => watchers.delete(tell)
}
export const useSheetOpen = () => useSyncExternalStore(watch, () => sheets > 0)

export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()

  // A layout effect closes the dialog while it is still on the page, so focus returns to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    count(1)
    // React's autoFocus runs before the dialog is visible, so it has no effect here.
    dialog.querySelector('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      count(-1)
    }
  }, [])

  return (
    <dialog
      ref={ref} aria-labelledby={titleId}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return // closing a file picker inside the sheet
        e.preventDefault()
        onClose()
      }}
      className="sheet mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink backdrop:bg-black/50 md:my-auto md:rounded-3xl"
    >
      <div className="mb-4 flex items-center gap-3">
        <Owl size={40} className="shrink-0" />
        <h2 id={titleId} className="min-w-0 flex-1 font-display text-2xl font-medium">{title}</h2>
        <Button look="quiet" className="-mr-2 px-2" aria-label="Close" onClick={onClose}><X aria-hidden /></Button>
      </div>
      {children}
    </dialog>
  )
}
