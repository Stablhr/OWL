import { useId, useLayoutEffect, useRef, useState } from 'react'
import { saveSettings } from '../data/settings.js'
import { react } from '../owl/diggy.js'
import PetDiggy from '../owl/PetDiggy.jsx'
import Button from '../ui/Button.jsx'
import { useOwl } from '../ui/owlData.js'
import { useSheetOpen } from '../ui/Sheet.jsx'
import { LEVEL_ADDS } from './levels.js'
import SceneFrame from './SceneFrame.jsx'
import Tree from './Tree.jsx'

const and = (list) => new Intl.ListFormat('en').format(list)

function wordsFor({ intro, level, from, trees, finished }) {
  if (intro) {
    const count = trees.length && `with ${trees.length} ${trees.length === 1 ? 'tree' : 'trees'}`
    return level.number > 1 || count
      ? { title: 'Your forest has grown', lines: [`It grew from what you've already done. You start at level ${[level.number, level.name, count].filter(Boolean).join(', ')}.`] }
      : { title: 'Your Home is now a forest', lines: ['It grows as you save and record.'] }
  }
  const added = Object.entries(LEVEL_ADDS).filter(([n]) => n > from && n <= level.number).map(([, thing]) => thing)
  const levelUp = level.number > from && [`Level ${level.number}`, level.name].join(', ')
  const adds = levelUp && added.length > 0 && `Your forest now has ${and(added)}.`
  if (!finished.length) return { title: `Level ${level.number}`, lines: [`You are a ${level.name}.`, adds] }
  const names = and(finished.map((tree) => tree.name))
  return {
    title: finished.length === 1 ? `Your ${names} tree is fully grown` : `Your ${names} trees are fully grown`,
    lines: [finished.length === 1 ? 'You reached your goal.' : 'You reached your goals.', levelUp && `You also reached ${levelUp}.`, adds],
  }
}

function Screen({ title, lines, trees, onClose }) {
  const ref = useRef(null)
  const id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-autofocus]').focus()
    react('party')
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref} aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-card text-ink backdrop:bg-black/50 sm:m-auto sm:h-[45rem] sm:max-h-[96dvh] sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex min-h-full flex-col">
        <SceneFrame label="Your forest" className="flex grow flex-col items-center justify-end pt-[max(0.5rem,env(safe-area-inset-top))] pb-12">
          <PetDiggy mood="happy" className="w-[min(250px,40dvh)] [&_svg]:h-auto [&_svg]:w-full" />
          {trees.slice(0, 2).map((tree, i) => <Tree key={tree.id} {...tree} size={88} className={`absolute bottom-7 ${i ? 'right-0' : 'left-0'}`} />)}
        </SceneFrame>
        <div className="relative -mt-5 space-y-3 rounded-t-3xl bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
          <h2 id={id} className="font-display text-3xl font-medium break-words">{title}</h2>
          {lines.filter(Boolean).map((line) => <p key={line}>{line}</p>)}
          <Button data-autofocus className="w-full" onClick={onClose}>Keep growing</Button>
        </div>
      </div>
    </dialog>
  )
}

// A full-screen moment for a new level or a finished goal, once each. It waits until no form is open.
export default function Celebration() {
  const { forest, settings } = useOwl()
  const [closed, setClosed] = useState(null)
  const busy = useSheetOpen()
  const { level } = forest
  const all = [...forest.trees, ...forest.grove]
  const finished = all.filter((tree) => tree.golden && !settings.celebratedGoals.includes(tree.id))
  const intro = !settings.forestIntroSeen
  const from = settings.celebratedLevel
  const what = [intro, level.number > from && level.number, ...finished.map((tree) => tree.id)].join()

  // Without quests the day is not open yet, and earlier days have no points.
  if (busy || !forest.quests.length || closed === what || !(intro || level.number > from || finished.length)) return null

  // It goes away once it is saved as seen, so leaving the app right after cannot show it again.
  function close() {
    saveSettings({
      forestIntroSeen: true, celebratedLevel: Math.max(level.number, from),
      celebratedGoals: [...settings.celebratedGoals, ...finished.map((tree) => tree.id)],
    }).catch(console.error).finally(() => setClosed(what))
  }
  return <Screen {...wordsFor({ intro, level, from, trees: all, finished })} trees={intro ? all : finished} onClose={close} />
}
