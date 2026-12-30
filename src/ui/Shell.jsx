import { CalendarCheck, House, List, Plus, Settings, Target } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import Fireflies from '../forest/Fireflies.jsx'
import UpdatePrompt from '../pwa/UpdatePrompt.jsx'
import { useOwl } from './owlData.js'
import { ToastHost } from './Toast.jsx'

const LINKS = [
  { to: '/', label: 'Home', icon: House },
  { to: '/transactions', label: 'List', icon: List },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/plan', label: 'Plan', icon: CalendarCheck },
]

const item =
  'flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-semibold text-quiet aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4 md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-4 md:text-base md:aria-[current=page]:bg-soft'

export default function Shell({ AddForm }) {
  const [adding, setAdding] = useState(false)
  const { diggyMoves } = useOwl().settings
  const [before, after] = [LINKS.slice(0, 2), LINKS.slice(2)]
  const link = ({ to, label, icon: Icon }) => (
    <NavLink key={to} to={to} end className={item}>
      <Icon aria-hidden className="size-6" />
      {label}
    </NavLink>
  )

  return (
    <div className="md:pl-60">
      <div className="fixed inset-0 -z-1 md:left-60"><Fireflies count={6} edges still={!diggyMoves} /></div>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-xl focus:bg-card focus:p-3">
        Skip to content
      </a>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-1 border-t border-line bg-card px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:inset-y-0 md:right-auto md:w-60 md:flex-col md:items-stretch md:border-t-0 md:border-r md:p-4"
      >
        <span aria-hidden className="hidden px-4 pb-4 font-display md:order-first text-3xl font-semibold md:block">Owllet</span>
        {before.map(link)}
        <button
          type="button" onClick={() => setAdding(true)}
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-action font-semibold text-on-action active:opacity-80 md:order-first md:mb-3 md:h-12 md:w-full md:gap-2 md:rounded-xl"
        >
          <Plus aria-hidden className="size-7" />
          <span className="sr-only md:not-sr-only">Add</span>
        </button>
        {after.map(link)}
      </nav>
      <main
        id="main" tabIndex={-1}
        className="group/main relative mx-auto max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-8 md:pb-12"
      >
        <NavLink
          to="/settings" aria-label="Settings"
          className="absolute z-2 top-[max(1rem,env(safe-area-inset-top))] right-3 flex size-11 items-center justify-center rounded-full text-quiet group-has-[.forest]/main:bg-[#fff8e4] group-has-[.forest]/main:text-[#173b2a] aria-[current=page]:hidden md:top-8 md:right-7 md:group-has-[.forest]/main:top-11 md:group-has-[.forest]/main:right-11"
        >
          <Settings aria-hidden />
        </NavLink>
        <UpdatePrompt />
        <Outlet />
      </main>
      <ToastHost />
      {adding && <AddForm onClose={() => setAdding(false)} />}
    </div>
  )
}
