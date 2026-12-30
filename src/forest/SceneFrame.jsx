import { useEffect, useRef } from 'react'
import JungleScene from '../ui/JungleScene.jsx'
import { useOwl } from '../ui/owlData.js'
import Fireflies from './Fireflies.jsx'

const at = (x, y, children, s = 1) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>

const flower = ([x, y, fill]) => (
  <g key={x} transform={`translate(${x} ${y}) scale(.75)`}>
    <path d="M0 0 V12" stroke="#35683b" strokeWidth="2.5" />
    {[0, 72, 144, 216, 288].map((r) => <circle key={r} r="3.4" cy="-4" fill={fill} transform={`rotate(${r})`} />)}
    <circle r="2.6" fill="#e7a83e" />
  </g>
)
const mushroom = ([x, y, s]) => at(x, y, (
  <>
    <path d="M-4 0 q-1 -12 1 -14 h6 q2 2 1 14z" fill="#fff4da" /><path d="M-14 -12 C-13 -27 13 -27 14 -12z" fill="#b52e4c" />
    <circle cx="-5" cy="-17" r="2.2" fill="#fff4da" /><circle cx="4" cy="-20" r="2" fill="#fff4da" /><circle cx="8" cy="-14.5" r="1.6" fill="#fff4da" />
  </>
), s)
const butterfly = ([x, y, fill], i) => (
  <g key={x} transform={`translate(${x} ${y}) rotate(${i * 24 - 20}) scale(.8)`}><g className="flutter">
    <path d="M0 0 C-4 -13 -15 -11 -12 -3 C-15 3 -6 9 0 0z M0 0 C4 -13 15 -11 12 -3 C15 3 6 9 0 0z" fill={fill} />
    <path d="M0 -6 V6" stroke="#2a1626" strokeWidth="2.4" strokeLinecap="round" />
  </g></g>
)
const duck = ([x, y, s, fill]) => at(x, y, (
  <>
    <path d="M-10 -3 C-8 6 8 6 10 -2 C5 -3 2 -5 1 -8 C-3 -4 -6 -3 -10 -3z" fill={fill} /><circle cx="4" cy="-9" r="4.5" fill={fill} />
    <path d="M8 -10 l6 2 l-6 2z" fill="#e87832" /><circle cx="5" cy="-10" r="1" fill="#2a1626" />
  </>
), s)

// What levels 2 to 9 add, from the back to the front. They keep clear of Diggy in the middle, and of the trees beside him.
const ADDITIONS = [
  [9, at(153, 133, (
    <>
      <path d="M-4 24 V46 M8 24 V46 M-4 32 H8 M-4 40 H8" stroke="#6b4438" strokeWidth="2.5" />
      <path d="M-22 -4 H26 V24 H-22z" fill="#a9745f" /><path d="M-30 -3 L2 -28 L34 -3z" fill="#96233f" />
      <path d="M-26 24 H30 v5 H-26z" fill="#6b4438" /><path d="M-3 24 V9 a7 7 0 0 1 14 0 V24z" fill="#5a2440" />
      <circle cx="-12" cy="9" r="5" fill="#ffd97a" />
    </>
  ), 0.6)],
  [8, at(328, 150, (
    <g fill="#8a5a44">
      <path d="M-20 -14 h40 v5 h-40z M-20 -6 h40 v5 h-40z" /><path d="M-23 3 h46 v5 h-46z" fill="#a9745f" />
      <path d="M-18 -14 h4 v30 h-4z M14 -14 h4 v30 h-4z" />
    </g>
  ), 0.6)],
  [6, at(150, 236, (
    <>
      <ellipse rx="32" ry="9" fill="#6b8f86" /><ellipse rx="29" ry="7.4" fill="#8cc4cf" />
      <path d="M-14 3 q6 -3 12 0 M8 4 q6 -3 12 0" stroke="#e6f6f4" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  ))],
  [7, <g key="ducks">{[[145, 236, 0.75, '#fff4da'], [159, 237, 0.42, '#ffd97a'], [167, 236, 0.42, '#ffd97a'], [174, 235, 0.42, '#ffd97a']].map(duck)}</g>],
  [5, at(240, 0, (
    <g fill="#c9c3b2" stroke="#948b78" strokeWidth="1">
      <ellipse cx="-22" cy="239" rx="12" ry="3" /><ellipse cx="4" cy="240" rx="11" ry="3" /><ellipse cx="28" cy="239" rx="10" ry="3" />
      <ellipse cx="-34" cy="249" rx="14" ry="4" /><ellipse cx="0" cy="250" rx="15" ry="4.4" /><ellipse cx="35" cy="249" rx="14" ry="4" />
    </g>
  ))],
  [2, <g key="flowers">{[[190, 241, '#f2a0ae'], [60, 226, '#f2a0ae'], [84, 238, '#fff4da'], [396, 226, '#e87832'], [420, 236, '#f2a0ae']].map(flower)}</g>],
  [3, <g key="mushrooms">{[[292, 249, 0.5], [104, 232, 0.75], [378, 240, 0.7]].map(mushroom)}</g>],
  [4, <g key="butterflies">{[[168, 121, '#e87832'], [322, 122, '#b52e4c'], [92, 140, '#e7a83e']].map(butterfly)}</g>],
]

// The clearing, with everything the person's level has added. Home and Forest each stand Diggy and the trees in it.
export default function SceneFrame({ label, className = '', children }) {
  const { forest, settings } = useOwl()
  const scene = useRef(null)

  // Nothing moves while it is off screen, to save the battery.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => scene.current?.toggleAttribute('data-paused', !entry.isIntersecting))
    watcher.observe(scene.current)
    return () => watcher.disconnect()
  }, [])

  return (
    <section ref={scene} aria-label={label} data-still={settings.diggyMoves ? undefined : ''} className={`forest relative isolate overflow-hidden ${className}`}>
      <JungleScene className="absolute inset-0 -z-1 size-full">
        {ADDITIONS.filter(([from]) => forest.level.number >= from).map(([from, drawing]) => <g key={from} data-level={from}>{drawing}</g>)}
      </JungleScene>
      <span className="absolute inset-0 -z-1"><Fireflies /></span>
      {children}
    </section>
  )
}
