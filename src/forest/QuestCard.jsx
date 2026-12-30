import { Circle, CircleCheck } from 'lucide-react'
import { spentNothing, undoSpentNothing } from '../data/days.js'
import Button from '../ui/Button.jsx'
import { isDoubleTap } from '../ui/doubleTap.js'
import { messageFor } from '../ui/messages.js'
import { showToast } from '../ui/Toast.jsx'
import { DAILY_LIMIT } from './points.js'

async function saySpentNothing(today) {
  if (isDoubleTap()) return
  try {
    await spentNothing(today)
    showToast({ text: 'Nothing spent today', undo: () => undoSpentNothing(today) })
  } catch (e) {
    showToast({ text: messageFor(e.code), act: 'oops' })
  }
}

export default function QuestCard({ quests, points, today, onStart }) {
  if (!quests.length) return null
  return (
    <section aria-labelledby="quests" className="rounded-2xl bg-card p-4">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="quests" className="font-display text-xl font-medium">Today's quests</h2>
        <span className="tabular text-sm font-semibold text-quiet">{points} of {DAILY_LIMIT} points</span>
      </div>
      <ul>
        {quests.map((quest) => (
          <li key={quest.kind}>
            {quest.done ? (
              <p className="flex min-h-11 items-center gap-3 text-quiet">
                <CircleCheck aria-hidden className="shrink-0 text-(--saved)" />
                <span><span className="sr-only">Done: </span>{quest.label}</span>
              </p>
            ) : (
              <button type="button" onClick={() => onStart(quest)} className="flex min-h-11 w-full items-center gap-3 rounded-lg text-left font-semibold active:bg-soft">
                <Circle aria-hidden className="shrink-0 text-line" />
                {quest.label}
              </button>
            )}
            {quest.kind === 'record' && !quest.done && (
              <Button look="secondary" className="mb-1 ml-9" onClick={() => saySpentNothing(today)}>I spent nothing today</Button>
            )}
          </li>
        ))}
      </ul>
      {quests.every((quest) => quest.done) && <p className="mt-1 font-bold text-(--saved)">All done for today</p>}
    </section>
  )
}
