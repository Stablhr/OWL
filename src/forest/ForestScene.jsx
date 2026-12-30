import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import PetDiggy from '../owl/PetDiggy.jsx'
import { formatDay, formatLongDay } from '../ui/format.js'
import JungleScene from '../ui/JungleScene.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Tree from './Tree.jsx'

const plate = 'rounded-2xl bg-[#fff4da] text-[#173b2a] ring-2 ring-[#8a5a44]'

// Where trees stand, as the share of the width at their middle. Diggy keeps the space around 64%.
const PLACES = [[], [18], [15, 88], [14, 37, 88]]
const GROVE = [5, 27, 50, 76, 96]

const at = (x, y, children, s = 1) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>

// What levels 2 to 9 add, from the back of the scene to the front.
const ADDITIONS = [
  [9, at(150, 110, (
    <>
      <path d="M-4 24 V58 M8 24 V58 M-4 34 H8 M-4 43 H8 M-4 52 H8" stroke="#6b4438" strokeWidth="2.5" />
      <path d="M-22 -4 H26 V24 H-22z" fill="#a9745f" /><path d="M-30 -3 L2 -28 L34 -3z" fill="#96233f" />
      <path d="M-26 24 H30 v5 H-26z" fill="#6b4438" /><path d="M-3 24 V9 a7 7 0 0 1 14 0 V24z" fill="#5a2440" />
      <circle cx="-12" cy="9" r="5" fill="#ffd97a" />
    </>
  ))],
  [8, at(238, 172, (
    <g fill="#8a5a44">
      <path d="M-20 -14 h40 v5 h-40z M-20 -6 h40 v5 h-40z" /><path d="M-23 3 h46 v5 h-46z" fill="#a9745f" />
      <path d="M-18 -14 h4 v30 h-4z M14 -14 h4 v30 h-4z" />
    </g>
  ), 0.75)],
  [6, at(164, 230, (
    <>
      <ellipse rx="37" ry="10" fill="#6b8f86" /><ellipse rx="33" ry="8" fill="#8cc4cf" />
      <path d="M-16 -1 q7 -3 14 0 M4 3 q7 -3 14 0" stroke="#e6f6f4" strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="-20" cy="3" rx="6" ry="2.5" fill="#6e963d" /><circle cx="-20" cy="1" r="2.4" fill="#f2a0ae" />
    </>
  ))],
  [5, at(238, 0, (
    <g fill="#c9c3b2" stroke="#948b78" strokeWidth="1">
      <ellipse cx="4" cy="196" rx="6" ry="2.4" /><ellipse cx="12" cy="205" rx="8" ry="3" /><ellipse cx="4" cy="215" rx="10" ry="3.6" />
      <ellipse cx="-8" cy="227" rx="12" ry="4.2" /><ellipse cx="14" cy="236" rx="13" ry="4.6" />
    </g>
  ))],
  [2, at(0, 0, [[98, 226, '#f2a0ae'], [114, 236, '#fff4da'], [332, 229, '#e87832'], [345, 238, '#fff4da'], [394, 224, '#f2a0ae']].map(([x, y, fill]) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M0 0 V12" stroke="#35683b" strokeWidth="2.5" />
      {[0, 72, 144, 216, 288].map((r) => <circle key={r} r="3.4" cy="-4" fill={fill} transform={`rotate(${r})`} />)}
      <circle r="2.6" fill="#e7a83e" />
    </g>
  )))],
  [3, at(0, 0, [[206, 241, 0.75], [217, 243, 0.55], [360, 241, 0.7]].map(([x, y, s]) => at(x, y, (
    <>
      <path d="M-4 0 q-1 -12 1 -14 h6 q2 2 1 14z" fill="#fff4da" /><path d="M-14 -12 C-13 -27 13 -27 14 -12z" fill="#b52e4c" />
      <circle cx="-5" cy="-17" r="2.2" fill="#fff4da" /><circle cx="4" cy="-20" r="2" fill="#fff4da" /><circle cx="8" cy="-14.5" r="1.6" fill="#fff4da" />
    </>
  ), s)))],
  [4, at(0, 0, [[196, 132, '#e87832'], [210, 108, '#b52e4c'], [116, 146, '#e7a83e']].map(([x, y, fill], i) => (
    <g key={x} transform={`translate(${x} ${y}) rotate(${i * 24 - 20})`}><g className="flutter">
      <path d="M0 0 C-4 -13 -15 -11 -12 -3 C-15 3 -6 9 0 0z M0 0 C4 -13 15 -11 12 -3 C15 3 6 9 0 0z" fill={fill} />
      <path d="M0 -6 V6" stroke="#2a1626" strokeWidth="2.4" strokeLinecap="round" />
    </g></g>
  )))],
  [7, at(0, 0, [[100, 168], [178, 150], [214, 178], [268, 136], [306, 160], [376, 132], [392, 176]].map(([x, y], i) => (
    <g key={x} className="glimmer" style={{ animationDelay: `${i * -0.7}s` }}>
      <circle cx={x} cy={y} r="7" fill="#ffe88a" opacity=".4" /><circle cx={x} cy={y} r="2.8" fill="#fff6c4" stroke="#e7a83e" />
    </g>
  )))],
]

const Lantern = ({ paid }) => (
  <svg viewBox="0 0 30 46" width="24" height="37" overflow="visible">
    {paid && <circle cx="15" cy="26" r="21" fill="#ffd97a" opacity=".45" />}
    <path d="M15 0 V9" stroke="#6b4438" strokeWidth="2" />
    <path d="M9 9 h12 l3 5 H6z M7 38 h16 l-2 5 H9z" fill="#6b4438" />
    <rect x="6" y="14" width="18" height="24" rx="5" fill={paid ? '#ffd05a' : '#dcd6c0'} stroke="#6b4438" strokeWidth="2" />
    {paid && <path d="M15 20 c6 7 4 13 0 13 c-4 0 -6 -6 0 -13z" fill="#e87832" />}
  </svg>
)

function LevelPlate({ level }) {
  return (
    <div className={`${plate} flex max-w-[calc(100%-3.5rem)] items-center gap-2 self-start py-1 pr-3 pl-1.5`}>
      <b aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gold">{level.number}</b>
      <div className="min-w-0 text-sm leading-snug font-bold">
        <span className="sr-only">Level {level.number}, </span>{level.name}
        <span className="sr-only">. {level.into} of {level.needed} points to the next level.</span>
        <span aria-hidden className="mt-0.5 block h-2 w-28 max-w-full overflow-hidden rounded-full bg-[#dbe0c2]">
          <span className="block h-full origin-left bg-leaf" style={{ transform: `scaleX(${level.into / level.needed})` }} />
        </span>
      </div>
    </div>
  )
}

const sign = 'max-w-full truncate rounded-lg bg-[#fff4da] px-1.5 text-[0.8125rem] font-bold text-[#173b2a] ring-2 ring-[#8a5a44]'

const treeName = ({ name, percent, balance, target }, money) =>
  `${name} tree, ${target ? `${percent} percent, ${money(balance)} of ${money(target)}` : `${money(balance)} saved`}`

// Diggy's clearing. Everything here is drawn from the person's own records.
export default function ForestScene({ greeting, lines, mood, onPlant }) {
  const { forest, settings } = useOwl()
  const { level, trees, moreTrees, grove, lanterns } = forest
  const money = useMoney()
  const scene = useRef(null)
  // Something more urgent starts Diggy from his first line again.
  const [tapped, setTapped] = useState({ first: null, count: 0 })
  const [said, setSaid] = useState('')
  const count = tapped.first === lines[0] ? tapped.count : 0
  const line = lines[count % lines.length]

  // Nothing moves while it is off screen, to save the battery.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => scene.current?.toggleAttribute('data-paused', !entry.isIntersecting))
    watcher.observe(scene.current)
    return () => watcher.disconnect()
  }, [])

  function nextLine() {
    setTapped({ first: lines[0], count: count + 1 })
    setSaid(lines[(count + 1) % lines.length] ?? '')
  }

  return (
    <section
      ref={scene} aria-label="Your forest" data-still={settings.diggyMoves ? undefined : ''}
      className="forest relative isolate -mx-4 -mt-[max(1rem,env(safe-area-inset-top))] overflow-hidden pt-[env(safe-area-inset-top)] md:mx-0 md:mt-0 md:rounded-3xl"
    >
      <JungleScene className="absolute inset-0 -z-1 size-full">{ADDITIONS.filter(([from]) => level.number >= from).map(([, drawing]) => drawing)}</JungleScene>
      {/* A stage of one width, so the things people own line up with the drawing on every screen. It grows with the text. */}
      <div className="relative mx-auto flex min-h-94 max-w-98 flex-col gap-2 px-3 pt-3 pb-44">
        {grove.slice(0, 5).map((tree, i) => (
          <span key={tree.id} className="absolute bottom-36 -z-1 -translate-x-1/2" style={{ left: `${GROVE[i]}%` }}><Tree stage={5} golden={tree.golden} flowers={tree.flowers} size={40} /></span>
        ))}

        <LevelPlate level={level} />
        <div className={`${plate} max-w-full self-start px-3 py-0.5`}>
          <h1 className="font-display text-xl leading-snug font-medium break-words">{greeting}</h1>
          <p className="text-sm leading-snug">{formatLongDay(forest.today)}</p>
        </div>

        {lanterns.length > 0 && (
          <>
            <div aria-hidden className="flex gap-1.5 self-end border-t-3 border-[#6b4438] px-2">
              {lanterns.map((lantern) => <Lantern key={lantern.billId + lantern.dueDate} paid={lantern.paid} />)}
            </div>
            <ul aria-label="Bills this month" className="sr-only">
              {lanterns.map(({ billId, name, dueDate, paid }) => <li key={billId + dueDate}>{name}, due {formatDay(dueDate)}, {paid ? 'paid' : 'not paid yet'}</li>)}
            </ul>
          </>
        )}

        {line && (
          <p data-testid="speech" className="relative mt-auto -mr-1 w-44 max-w-full self-end rounded-2xl bg-white px-2.5 py-1.5 text-sm leading-tight font-semibold break-words text-[#173b2a] after:absolute after:-bottom-1.5 after:left-10 after:size-3 after:rotate-45 after:bg-white">
            {line}
          </p>
        )}
        <p role="status" className="sr-only">{said}</p>

        {trees.map((tree, i) => (
          <Link key={tree.id} to={`/goals#goal-${tree.id}`} aria-label={treeName(tree, money)} className="absolute bottom-13 flex w-[23%] -translate-x-1/2 flex-col items-center rounded-lg" style={{ left: `${PLACES[trees.length][i]}%` }}>
            <Tree {...tree} size="100%" className="-mb-1 h-auto w-full" />
            <span className={sign}>{tree.name}</span>
          </Link>
        ))}
        {moreTrees > 0 && (
          <Link to="/goals" className="absolute right-2 bottom-2 flex min-h-11 items-center whitespace-nowrap"><span className={sign}>and {moreTrees} more</span></Link>
        )}
        {trees.length === 0 && (
          <button type="button" onClick={onPlant} className="absolute bottom-13 left-[22%] flex w-[36%] -translate-x-1/2 flex-col items-center gap-1 rounded-lg">
            <svg aria-hidden viewBox="0 0 80 30" className="w-20"><path d="M2 29 C12 6 68 6 78 29z" fill="#8a5a44" /><path d="M26 18 q14 -8 28 0" stroke="#5a3a2e" strokeWidth="4" fill="none" strokeLinecap="round" /></svg>
            <span className={`${sign} whitespace-normal`}>{grove.length ? 'Plant a new tree' : 'Plant your first tree'}</span>
          </button>
        )}

        <PetDiggy mood={mood} size={96} onPet={nextLine} className="absolute bottom-14 left-[64%] w-[24%] -translate-x-1/2 [&_svg]:h-auto [&_svg]:w-full" />
      </div>
    </section>
  )
}
