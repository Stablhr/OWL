import { MotionConfig } from 'motion/react'
import { Component, useEffect, useMemo } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router'
import { openDay } from './data/days.js'
import { keepStorage } from './data/storage.js'
import { buildForest } from './forest/buildForest.js'
import { useDiggyWatching } from './owl/diggy.js'
import Goals from './pages/Goals.jsx'
import Home from './pages/Home.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Plan from './pages/Plan.jsx'
import Settings from './pages/Settings.jsx'
import Transactions from './pages/Transactions.jsx'
import TransactionForm from './forms/TransactionForm.jsx'
import Button from './ui/Button.jsx'
import { OwlData, useOwlQuery } from './ui/owlData.js'
import Shell from './ui/Shell.jsx'
import { useToday } from './ui/useToday.js'

class ErrorScreen extends Component {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto max-w-md space-y-4 p-6">
        <h1 className="font-display text-3xl font-medium">Owllet couldn't open</h1>
        <p>
          Your records have not been deleted. Close other Owllet tabs, make sure you are not in private browsing, then
          open Owllet again.
        </p>
        <Button onClick={() => location.reload()}>Open again</Button>
      </main>
    )
  }
}

function useTheme(theme) {
  useEffect(() => {
    if (!theme) return
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && dark.matches)
      document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme])
}

const Onboarded = ({ yes }) => (yes ? <Outlet /> : <Navigate to="/welcome" replace />)

function Pages() {
  const data = useOwlQuery()
  useDiggyWatching()
  useTheme(data?.settings.theme)
  const onboarded = data?.settings.onboarded
  // Asked once there are records, however they got here, and again on later visits if the browser said no.
  useEffect(() => {
    if (onboarded) keepStorage().catch(console.error)
  }, [onboarded])
  const today = useToday()
  // True on the first visit of a day, at midnight, and after restoring a backup from before the forest.
  const isNewDay = onboarded && !data.days.some((day) => day.id === today && day.quests)
  useEffect(() => {
    if (isNewDay) openDay(today).catch(console.error)
  }, [isNewDay, today])
  const value = useMemo(() => data && { ...data, forest: buildForest(data, today) }, [data, today])
  if (!data) return <main className="min-h-dvh" aria-busy />

  return (
    <OwlData value={value}>
      <Routes>
        <Route path="/welcome" element={data.settings.onboarded ? <Navigate to="/" replace /> : <Onboarding />} />
        <Route element={<Onboarded yes={data.settings.onboarded} />}>
          <Route element={<Shell AddForm={TransactionForm} />}>
            <Route index element={<Home />} />
            <Route path="transactions" element={<Transactions />} />
            <Route path="goals" element={<Goals />} />
            <Route path="plan" element={<Plan />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </OwlData>
  )
}

export default function App() {
  return (
    <ErrorScreen>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Pages />
        </BrowserRouter>
      </MotionConfig>
    </ErrorScreen>
  )
}
