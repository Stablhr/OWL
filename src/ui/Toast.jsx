import { useEffect, useRef, useState } from 'react'
import { changesBetween } from '../forest/changes.js'
import { react } from '../owl/diggy.js'
import Owl from '../owl/Owl.jsx'
import { messageFor } from './messages.js'
import { useOwl } from './owlData.js'

let show = () => {}
// Diggy reacts to every message, so `act` names a reaction when it isn't plain good news.
export function showToast({ act = 'cheer', ...toast }) {
  react(act)
  show(toast)
}

const TOGETHER = 1000
const SECONDS = 6
const stamp = () => ({ at: Date.now(), key: Math.random() })
const allDone = ({ quests }) => quests.length > 0 && quests.every((quest) => quest.done)

function wordsOf({ text, points, fruit }) {
  if (!text && !fruit) return `+${points} points`
  const parts = [text, fruit && `Your ${fruit.name} tree has ${fruit.count} ${fruit.count === 1 ? 'fruit' : 'fruits'}`]
  const sentences = parts.filter(Boolean).map((part, _, { length }) => (points || length > 1 ? part.replace(/\.?$/, '.') : part))
  return [...sentences, points > 0 && `+${points}`].filter(Boolean).join(' ')
}

export function ToastHost() {
  const { forest, settings } = useOwl()
  const [toast, setToast] = useState(null)
  const seen = useRef({ forest, settings })

  // What was earned shares one message with what was saved, whichever of the two is known first.
  useEffect(() => {
    show = (next) => setToast((last) => ({ ...(last && !last.text && Date.now() - last.at < TOGETHER && { points: last.points, fruit: last.fruit }), ...next, ...stamp() }))
    return () => (show = () => {})
  }, [])

  useEffect(() => {
    const before = seen.current
    seen.current = { forest, settings }
    if (before.settings.createdAt !== settings.createdAt) return // a restored backup earns nothing
    if (before.forest.today === forest.today && before.forest.quests.length && !allDone(before.forest) && allDone(forest)) react('party')
    const earned = changesBetween(before.forest, forest)
    if (!earned.points && !earned.fruit) return
    setToast((last) => (last && (last.undo || Date.now() - last.at < TOGETHER) ? { ...last, ...earned } : { ...earned, ...stamp() }))
  }, [forest, settings])

  useEffect(() => {
    if (!toast) return
    // Seconds only count while it can be seen, so a celebration over it does not use up the time for Undo.
    let left = SECONDS
    const timer = setInterval(() => {
      if (document.querySelector('dialog[open]')) left = SECONDS
      else if (--left <= 0) setToast(null)
    }, 1000)
    return () => clearInterval(timer)
  }, [toast])

  async function undo() {
    const { undo } = toast
    setToast(null)
    try {
      await undo()
      showToast({ text: 'Restored', act: 'relief' })
    } catch (e) {
      showToast({ text: messageFor(e.code), act: 'oops' })
    }
  }

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 flex justify-center px-4 md:bottom-8">
      {toast && (
        <div key={toast.key} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-[#173b2a] py-2 pr-2 pl-3 text-[#f7f0d9] shadow-lg ring-1 ring-[#6f8f7c]">
          <span className="relative shrink-0">
            <Owl size={32} greets={false} />
            {toast.points > 0 && settings.diggyMoves && <b aria-hidden className="points-rise">+{toast.points}</b>}
          </span>
          <span data-testid="message" className="py-2">{wordsOf(toast)}</span>
          {toast.undo && (
            <button type="button" onClick={undo} className="min-h-11 rounded-lg px-3 font-bold text-lime underline underline-offset-4">Undo</button>
          )}
        </div>
      )}
    </div>
  )
}
