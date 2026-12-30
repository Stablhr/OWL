import { useEffect } from 'react'

const actors = new Set()
let last = { name: null, at: -Infinity }

// Tells every Diggy on screen that something happened. Names are in acts.js.
export function react(name) {
  last = { name, at: performance.now() }
  actors.forEach((actor) => actor.play(name))
}

// A Diggy that appears because of an action, such as the one in a message, joins in with it.
export const justHappened = () => (performance.now() - last.at < 800 ? last.name : null)

export function join(actor) {
  actors.add(actor)
  return () => actors.delete(actor)
}

const look = (x, y) => actors.forEach((actor) => actor.look(x, y))

const FIELDS = 'input, select, textarea'
const PICKED = 'select, input[type=radio], input[type=checkbox], input[type=date], input[type=file]'

// Watches the whole app, so a new screen gets these reactions without extra code.
export function useDiggyWatching() {
  useEffect(() => {
    let scrolled = 0
    const events = {
      pointerdown: (e) => look(e.clientX, e.clientY),
      pointermove: (e) => e.pointerType === 'mouse' && look(e.clientX, e.clientY),
      click: (e) => e.target.closest('a, button, summary') && react('tap'),
      focusin: (e) => {
        if (!e.target.matches(FIELDS)) return
        const box = e.target.getBoundingClientRect()
        look(box.x + box.width / 2, box.y + box.height / 2)
      },
      input: (e) => !e.target.matches(PICKED) && react('type'),
      change: (e) => e.target.matches(PICKED) && react('pick'),
      // Forms show their problems right after a refused save.
      submit: (e) => setTimeout(() => e.target.querySelector('[role=alert]') && react('oops'), 60),
      scroll: () => {
        look(innerWidth / 2, scrollY > scrolled ? innerHeight * 2 : -innerHeight)
        scrolled = scrollY
      },
    }
    const all = Object.entries(events)
    all.forEach(([type, run]) => document.addEventListener(type, run, { passive: true }))
    return () => all.forEach(([type, run]) => document.removeEventListener(type, run))
  }, [])
}
