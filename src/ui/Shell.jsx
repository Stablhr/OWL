import { CalendarDays, House, Plus, Settings, Target, TreeDeciduous } from 'lucide-react'
import { useLayoutEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigationType } from 'react-router'
import Celebration from '../forest/Celebration.jsx'
import Fireflies from '../forest/Fireflies.jsx'
import UpdatePrompt from '../pwa/UpdatePrompt.jsx'
import { useOwl } from './owlData.js'
import { FOREST, MONEY, PLAN } from './Tabs.jsx'
import { ToastHost } from './Toast.jsx'

const LINKS = [
  { label: 'Home', icon: House, pages: [{ to: '/' }] },
  { label: 'Money', icon: CalendarDays, pages: MONEY },
  { label: 'Forest', icon: TreeDeciduous, pages: FOREST },
  { label: 'Plan', icon: Target, pages: PLAN },
  { label: 'Settings', icon: Settings, pages: [{ to: '/settings' }], className: 'max-md:hidden md:mt-auto' },
]

const item =
  // Labels grow with the text size until five of them no longer fit.
  'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[min(0.875rem,5vw)] font-semibold text-quiet aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-4 md:min-h-12 md:flex-none md:flex-row md:justify-start md:gap-3 md:px-4 md:text-base md:aria-[current=page]:bg-soft'

export default function Shell({ AddForm }) {
  const [adding, setAdding] = useState(false)
  const { diggyMoves } = useOwl().settings
  const [before, after] = [LINKS.slice(0, 2), LINKS.slice(2)]
  const { pathname, hash, key } = useLocation()
  const how = useNavigationType()
  // A page opens at its top. Going back is left to the browser, which returns to where the person was.
  useLayoutEffect(() => {
    if (how !== 'POP' && !hash) scrollTo(0, 0)
  }, [key, how, hash])
  const link = ({ label, icon: Icon, pages, className = '' }) => (
    <Link key={label} to={pages[0].to} aria-current={pages.some(({ to }) => to.split('?')[0] === pathname) ? 'page' : undefined} className={`${item} ${className}`}>
      <Icon aria-hidden className="size-6" />
      {label}
    </Link>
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
          className="-mt-5 flex size-[60px] shrink-0 items-center justify-center rounded-full border-4 border-card bg-gold font-semibold text-[#173b2a] active:brightness-90 md:order-first md:mt-0 md:mb-3 md:h-12 md:w-full md:border-0 md:gap-2 md:rounded-xl"
        >
          <Plus aria-hidden className="size-7" />
          <span className="sr-only md:not-sr-only">Add</span>
        </button>
        {after.map(link)}
      </nav>
      <main
        id="main" tabIndex={-1}
        className="relative mx-auto max-w-2xl px-4 lg:max-w-[84rem] pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pt-8 md:pb-12"
      >
        <Link
          to="/settings" aria-label="Settings" aria-current={pathname === '/settings' ? 'page' : undefined}
          className="absolute z-2 top-[max(1rem,env(safe-area-inset-top))] right-3 flex size-11 items-center justify-center rounded-full bg-[#fff8e4] text-[#173b2a] aria-[current=page]:hidden md:hidden"
        >
          <Settings aria-hidden />
        </Link>
        <UpdatePrompt />
        <Outlet />
      </main>
      <ToastHost />
      <Celebration />
      {adding && <AddForm onClose={() => setAdding(false)} />}
    </div>
  )
}
