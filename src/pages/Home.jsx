import { formatLongDay } from '../ui/format.js'
import Page from '../ui/Page.jsx'
import { useToday } from '../ui/useToday.js'

export default function Home() {
  const today = useToday()
  return (
    <Page title="Home">
      <p>{formatLongDay(today)}</p>
    </Page>
  )
}
