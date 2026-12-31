import { useState } from 'react'
import { Link } from 'react-router'
import PetDiggy from '../owl/PetDiggy.jsx'
import { formatLongDay } from '../ui/format.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import SceneFrame from './SceneFrame.jsx'
import TreeLink, { sign } from './TreeLink.jsx'

const plate = 'rounded-2xl bg-[#fff8e4] text-[#173b2a]'

function LevelPlate({ level }) {
  return (
    <Link to="/forest" className={`${plate} flex max-w-[calc(100%-3.5rem)] items-center gap-2 self-start py-1 pr-3 pl-1.5`}>
      <b aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-display text-lg">{level.number}</b>
      <div className="min-w-0 text-sm leading-snug font-bold">
        <span className="sr-only">Level {level.number}, </span>{level.name}
        <span className="sr-only">. {level.into} of {level.needed} points to the next level.</span>
        <span aria-hidden className="mt-0.5 block h-2 w-28 max-w-full overflow-hidden rounded-full bg-[#dbe0c2]">
          <span className="block h-full origin-left bg-leaf" style={{ transform: `scaleX(${level.into / level.needed})` }} />
        </span>
      </div>
    </Link>
  )
}

const PLACES = ['left-[1%] w-[26%]', 'right-[1%] w-[26%]', '-left-[22%] w-[22%] max-xl:hidden']

// The top of Home: Diggy in his clearing, between the two goals that matter most. A large computer has room for a third.
export default function ForestScene({ greeting, lines, mood, onPlant }) {
  const { forest } = useOwl()
  const { level, trees, grove } = forest
  const money = useMoney()
  // Something more urgent starts Diggy from his first line again.
  const [tapped, setTapped] = useState({ first: null, count: 0 })
  const [said, setSaid] = useState('')
  const count = tapped.first === lines[0] ? tapped.count : 0
  const line = lines[count % lines.length]
  const more = trees.length - 2

  function nextLine() {
    setTapped({ first: lines[0], count: count + 1 })
    setSaid(lines[(count + 1) % lines.length] ?? '')
  }

  return (
    <SceneFrame label="Your forest" className="-mx-4 -mt-[max(1rem,env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] md:mx-0 md:mt-0 md:rounded-3xl">
      {/* A stage of one width, so the things people own line up with the drawing on every screen. It grows with the text. */}
      <div className="relative mx-auto flex max-w-98 flex-col gap-1.5 px-3 pt-3 pb-10">
        <LevelPlate level={level} />
        <div className={`${plate} max-w-full self-start px-3 py-0.5`}>
          <h1 className="font-display text-xl leading-snug font-medium break-words">{greeting}</h1>
          <p className="text-sm leading-snug">{formatLongDay(forest.today)}</p>
        </div>

        <div className="flex min-h-12 flex-col justify-end">
          {line && (
            <p data-testid="speech" className="relative max-w-[min(15rem,68%)] self-center rounded-2xl bg-white px-3 py-1.5 text-sm leading-tight font-semibold break-words text-[#173b2a] after:absolute after:-bottom-1.5 after:left-[calc(50%-0.375rem)] after:size-3 after:rotate-45 after:bg-white">
              {line}
            </p>
          )}
        </div>
        <p role="status" className="sr-only">{said}</p>

        <PetDiggy mood={mood} size={180} onPet={nextLine} className="w-[48%] self-center [&_svg]:h-auto [&_svg]:w-full" />

        {trees.slice(0, PLACES.length).map((tree, i) => <TreeLink key={tree.id} tree={tree} money={money} className={`absolute bottom-15 ${PLACES[i]}`} />)}
        {more > 0 && (
          <Link to="/forest" className={`absolute right-0.5 bottom-4 flex min-h-11 items-center whitespace-nowrap ${more === 1 ? 'xl:hidden' : ''}`}>
            <span className={sign}>and <span className="xl:hidden">{more}</span><span className="max-xl:hidden">{more - 1}</span> more</span>
          </Link>
        )}
        {trees.length === 0 && (
          <button type="button" onClick={onPlant} className="absolute bottom-15 left-[1%] flex w-[26%] flex-col items-center gap-1 rounded-lg">
            <svg aria-hidden viewBox="0 0 80 30" className="w-18"><path d="M2 29 C12 6 68 6 78 29z" fill="#8a5a44" /><path d="M26 18 q14 -8 28 0" stroke="#5a3a2e" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            <span className={`${sign} whitespace-normal`}>{grove.length ? 'Plant a new tree' : 'Plant your first tree'}</span>
          </button>
        )}
      </div>
    </SceneFrame>
  )
}
