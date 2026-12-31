import { useLayoutEffect, useRef, useState } from 'react'
import PetDiggy from '../owl/PetDiggy.jsx'
import { useOwl } from '../ui/owlData.js'
import { useWide } from '../ui/useWide.js'
import Tree from './Tree.jsx'
import { sign } from './TreeLink.jsx'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const WALK = 1200 // milliseconds

// `labels` are the middles of the plates for Start and stops 1 to 3. `words` is the height of Diggy's bubble in each quarter
// of the way, then at the tree, and `after` whether it follows him there on the right. They keep the stops' numbers in view.
// `hills` and `pond` reach past the drawing, to fill a screen of another shape.
const TALL = {
  width: 360, height: 440, tree: 84, diggy: 'w-[32%]', half: 16, trees: [[196, 352], [262, 268], [150, 250], [338, 76], [22, 346], [40, 40], [250, 40]],
  hills: [[20, 120, 120, 170], [350, 330, 110, 150], [60, 560, 260, 130], [330, -120, 200, 130]], pond: [345, 214, 46, 30],
  words: [328, 243, 152, 155, 55],
  path: 'M50 398 C180 408 322 394 312 332 S52 304 58 236 S318 220 304 158 S238 114 176 120',
  labels: [[50, 426], [236, 360], [92, 312], [222, 228]],
}
const WIDE = {
  width: 1000, height: 420, tree: 945, diggy: 'w-[16%]', half: 8, trees: [[180, 240], [430, 340], [640, 110], [560, 390], [890, 380], [230, 80], [40, 130]],
  hills: [[60, 80, 260, 150], [520, 420, 300, 130], [960, 300, 220, 170], [700, -40, 240, 110]], pond: [330, 372, 74, 28],
  words: [185, 100, 110, 130, 100], after: [true, false, true, false, false],
  path: 'M70 350 C230 380 300 300 330 220 S470 90 560 190 S690 370 770 300 S800 170 850 170',
  labels: [[70, 384], [352, 286], [480, 178], [681, 354]],
}
for (const drawing of [TALL, WIDE]) {
  drawing.line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  drawing.line.setAttribute('d', drawing.path)
}
const pointAt = ({ line }, share) => line.getPointAtLength(share * line.getTotalLength())
const percent = ({ width, height }, { x, y }) => ({ x: (x / width) * 100, y: (y / height) * 100 })

const placeOn = (drawing, share) => {
  const { x, y } = percent(drawing, pointAt(drawing, share))
  return `translate(${x}%, ${y}%)`
}

// Walks Diggy along the path when his place on it changes. Another goal or another drawing puts him there at once.
function useWalk(drawing, id, place) {
  const him = useRef(null)
  const was = useRef({})
  const [walking, setWalking] = useState(false)
  const still = !useOwl().settings.diggyMoves

  useLayoutEffect(() => {
    const from = was.current
    was.current = { drawing, id, place }
    him.current.style.transform = placeOn(drawing, place) // an unfinished walk may have left him elsewhere
    if (still || calm.matches || from.id !== id || from.drawing !== drawing || from.place === place) return
    setWalking(true)
    // Written out here because Motion's own `animate` would add 30 KB to the app.
    let frame
    let start
    const step = (now) => {
      start ??= now
      const done = Math.min((now - start) / WALK, 1)
      was.current.place = from.place + (place - from.place) * (done * done * (3 - 2 * done))
      him.current.style.transform = placeOn(drawing, was.current.place)
      if (done < 1) frame = requestAnimationFrame(step)
      else setWalking(false)
    }
    him.current.style.transform = placeOn(drawing, from.place)
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      setWalking(false)
    }
  }, [drawing, id, place, still])

  return [him, walking]
}

// The path from Start to a goal's tree, with Diggy at his place on it. Decorative apart from Diggy: the page says the same in words.
export default function MapScene({ map, tree, line, room }) {
  const drawing = useWide() ? WIDE : TALL
  const { width, height, path, labels } = drawing
  const end = pointAt(drawing, 1)
  const him = percent(drawing, pointAt(drawing, map.place))
  const quarter = Math.floor(map.place * 4)
  const [diggy, walking] = useWalk(drawing, tree?.id, map.place)
  const onRight = drawing.after?.[quarter] ?? him.x < 50

  return (
    <div
      className="relative mx-auto min-w-[min(100%,18rem)]" data-testid="map"
      style={{ aspectRatio: `${width} / ${height}`, width: `min(100%, (100dvh - ${room}) * ${width / height})` }}
    >
      <svg aria-hidden viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 -z-1 size-full" overflow="visible">
        <g fill="var(--scene-ground)" opacity=".55">{drawing.hills.map(([cx, cy, rx, ry]) => <ellipse key={cx} {...{ cx, cy, rx, ry }} />)}</g>
        <ellipse cx={drawing.pond[0]} cy={drawing.pond[1]} rx={drawing.pond[2]} ry={drawing.pond[3]} fill="#8cc4cf" stroke="#6b8f86" strokeWidth="4" />
        {drawing.trees.map(([x, y]) => <g key={x} transform={`translate(${x - 32} ${y - 73})`}><Tree stage={1} size={64} /></g>)}
        <g fill="none" strokeLinecap="round">
          <path d={path} stroke="var(--scene-path)" strokeWidth="24" />
          {map.place > 0 && <path d={path} pathLength="1" strokeDasharray={`${map.place} 2`} stroke="#e7a83e" strokeWidth="11" />}
        </g>
        {[{ at: 0, reached: true }, ...map.stops.slice(0, 3)].map(({ at, reached }, i) => {
          const { x, y } = pointAt(drawing, at)
          return (
            <g key={at} data-stop={i} data-reached={reached || undefined}>
              <circle cx={x} cy={y} r="16" fill={reached ? '#e7a83e' : '#fff8e4'} stroke="#6b4438" strokeWidth="4" />
              {i > 0 && <text x={x} y={y + 6} textAnchor="middle" fill="#173b2a" className="font-display text-[17px] font-semibold">{i}</text>}
            </g>
          )
        })}
      </svg>
      {labels.map(([x, y], i) => (
        <span
          key={x} aria-hidden className={`${sign} absolute -translate-1/2 whitespace-nowrap`}
          style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%` }}
        >
          {i ? map.stops[i - 1].label : 'Start'}
        </span>
      ))}
      {tree && (
        <span aria-hidden className="absolute -translate-x-1/2 -translate-y-full" style={{ left: `${(drawing.tree / width) * 100}%`, top: `${((end.y + 12) / height) * 100}%`, width: `${9000 / width}%` }}>
          <Tree {...tree} size="100%" className="h-auto w-full" />
        </span>
      )}

      {/* As large as the drawing, so moving it by a share of its own size moves Diggy by that share of the map. */}
      <div ref={diggy} className="pointer-events-none absolute inset-0" style={{ transform: placeOn(drawing, map.place) }}>
        <PetDiggy size={140} className={`pointer-events-auto absolute top-0 left-0 -translate-x-1/2 -translate-y-[97%] [&_svg]:h-auto [&_svg]:w-full ${drawing.diggy}`} />
      </div>
      {line && !walking && (
        <p
          data-testid="speech" className="absolute z-1 w-max -translate-y-1/2 rounded-2xl bg-white px-3 py-1.5 text-sm leading-tight font-semibold wrap-anywhere text-[#173b2a]"
          style={{
            [onRight ? 'left' : 'right']: `${(onRight ? him.x : 100 - him.x) + drawing.half}%`,
            maxWidth: `min(13rem, ${(onRight ? 100 - him.x : him.x) - drawing.half}%)`,
            top: `${(drawing.words[quarter] / height) * 100}%`,
          }}
        >
          {line}
        </p>
      )}
    </div>
  )
}
