import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ACTS, interrupts } from './acts.js'
import { join, justHappened } from './diggy.js'

const NAP_AFTER = 60_000
const PARTS = { body: ['body'], head: ['head'], wings: ['leftWing', 'rightWing'], wave: ['rightWing'] }

const calm = matchMedia('(prefers-reduced-motion: reduce)')

// Runs one Diggy: the act he is doing, where he looks, his blinks and his naps.
export function useActor({ still, greets }) {
  const svg = useRef(null)
  const running = useRef([])
  const current = useRef(null)
  const timers = useRef({})
  const [act, setAct] = useState(null)

  const part = (name) => svg.current?.querySelector(`[data-part=${name}]`)
  const mayMove = () => !still && !calm.matches

  function napLater() {
    clearTimeout(timers.current.nap)
    timers.current.nap = setTimeout(() => play('asleep'), NAP_AFTER)
  }

  function move(name, frames, ms) {
    const element = part(name)
    if (element) running.current.push(element.animate(frames.map((f) => ({ easing: 'ease-in-out', ...f })), { duration: ms }))
  }

  function perform({ ms, coins, fullTurn, ...steps }) {
    for (const [group, names] of Object.entries(PARTS)) {
      if (!steps[group]) continue
      // With no step at the very start or end, the browser uses his usual pose there.
      const frames = steps[group].map((transform, i, all) => ({ transform, offset: (i + 1) / (all.length + (fullTurn ? 0 : 1)) }))
      names.forEach((name) => move(name, frames, ms))
    }
    if (!coins) return
    for (const [i, x] of [-78, -40, 0, 40, 78].entries()) {
      move(`coin${i}`, [
        { transform: 'translate(0, 0) scale(.5)', opacity: 0 },
        { transform: `translate(${x * 0.7}px, ${-70 + Math.abs(x) * 0.3}px) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${x}px, 40px) scale(.9)`, opacity: 0 },
      ], ms * 0.8)
    }
  }

  function play(name) {
    if (name !== 'asleep') napLater()
    if (!interrupts(name, name === 'asleep' ? null : current.current)) return
    clearTimeout(timers.current.end)
    running.current.forEach((animation) => animation.cancel())
    running.current = []
    current.current = name
    setAct(name)
    if (mayMove()) perform(ACTS[name])
    if (name === 'asleep') return
    timers.current.end = setTimeout(() => {
      current.current = null
      setAct(null)
    }, ACTS[name].ms)
  }

  function look(x, y) {
    if (current.current === 'asleep') play('hello')
    napLater()
    const box = svg.current.getBoundingClientRect()
    const [dx, dy] = [x - (box.x + box.width / 2), y - (box.y + box.height * 0.4)]
    const reach = 5 / Math.max(Math.hypot(dx, dy), 1)
    // Kept on the drawing, because the pupils are not there while his eyes are closed.
    svg.current.style.setProperty('--gaze', `translate(${(dx * reach).toFixed(1)}px, ${(dy * reach).toFixed(1)}px)`)
  }

  function blinkLater() {
    timers.current.blink = setTimeout(() => {
      if (mayMove() && !document.hidden && current.current !== 'asleep') {
        part('eyes')?.animate({ transform: ['scaleY(1)', 'scaleY(.08)', 'scaleY(1)'] }, { duration: 160 })
      }
      blinkLater()
    }, 2500 + Math.random() * 3500)
  }

  const start = useEffectEvent(() => {
    const cause = justHappened()
    if (cause && ACTS[cause].rank > ACTS.hello.rank) play(cause)
    else if (greets) play('hello')
    napLater()
    blinkLater()
  })
  const onPlay = useEffectEvent(play)
  const onLook = useEffectEvent(look)

  useEffect(() => {
    const leave = join({ play: (name) => onPlay(name), look: (x, y) => onLook(x, y) })
    const pending = timers.current
    start()
    return () => {
      leave()
      Object.values(pending).forEach(clearTimeout)
      current.current = null
    }
  }, [])

  return { svg, act }
}
