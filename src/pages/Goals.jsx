import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { saveGoal } from '../data/goals.js'
import Tree from '../forest/Tree.jsx'
import { byPriority, treeFor } from '../forest/trees.js'
import GoalForm from '../forms/GoalForm.jsx'
import GoalMoveForm from '../forms/GoalMoveForm.jsx'
import TransactionForm from '../forms/TransactionForm.jsx'
import { requiredPace } from '../money/goals.js'
import { goalBalance } from '../money/ledger.js'
import { react } from '../owl/diggy.js'
import Button from '../ui/Button.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { formatFullDay } from '../ui/format.js'
import { useMoney, useOwl } from '../ui/owlData.js'
import Page from '../ui/Page.jsx'
import Progress from '../ui/Progress.jsx'
import { PLAN } from '../ui/Tabs.jsx'
import TransactionRow, { newestFirst } from '../ui/TransactionRow.jsx'
import { useToday } from '../ui/useToday.js'

const ORDER = { active: 0, archived: 0, paused: 1, completed: 2 }

function Pace({ goal, balance, today }) {
  const money = useMoney()
  if (goal.status === 'paused') return <p className="font-semibold">Paused</p>
  if (goal.status === 'completed') return <p className="font-semibold">Completed</p>
  if (goal.target && balance >= goal.target) return <p className="font-semibold">You saved all of it. Well done.</p>
  const pace = requiredPace(goal, balance, today)
  if (!pace) return null
  if (pace === 'overdue') return <p>The date has passed. Choose a new one when you're ready.</p>
  return (
    <p className="text-quiet">
      To reach it by {formatFullDay(goal.targetDate)}, set aside {money(pace.perDay)} a day, {money(pace.perWeek)} a week
      or {money(pace.perMonth)} a month.
    </p>
  )
}

function Goal({ goal, onSheet }) {
  const { transactions } = useOwl()
  const money = useMoney()
  const today = useToday()
  const tree = treeFor(goal, transactions)
  const { balance, percent } = tree
  const history = transactions.filter((tx) => tx.goalId === goal.id).sort(newestFirst)
  const done = percent >= 100

  return (
    <article id={`goal-${goal.id}`} aria-label={goal.name} className="scroll-mt-4 space-y-3 rounded-2xl bg-card p-4">
      <div className="flex items-center gap-3">
        <Tree {...tree} size={52} className="shrink-0" />
        <h2 className="min-w-0 flex-1 text-xl font-bold break-words">{goal.name}</h2>
        <Button look="quiet" className="-mr-3" onClick={() => onSheet({ edit: goal })}>Edit</Button>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="tabular font-semibold">{money(balance)}{goal.target && ` of ${money(goal.target)}`}</span>
        {goal.target && <span className="tabular">{percent}%</span>}
      </div>
      {goal.target && <Progress percent={percent} tone={done ? 'gold' : 'leaf'} />}
      <Pace {...{ goal, balance, today }} />
      <div className="flex flex-wrap gap-2">
        {goal.status !== 'completed' && !done && <Button onClick={() => onSheet({ move: goal, adding: true })}>Add money</Button>}
        {balance > 0 && <Button look={done ? 'primary' : 'secondary'} onClick={() => onSheet({ buyFrom: goal })}>Use this money</Button>}
        {balance > 0 && <Button look="secondary" onClick={() => onSheet({ move: goal })}>Move back</Button>}
        {goal.status === 'active' && history.length > 0 && (done || (balance === 0 && history[0].type === 'goal_out')) && (
          <Button look="secondary" onClick={() => saveGoal({ id: goal.id, status: 'completed' }).then(() => react('party'))}>Mark as completed</Button>
        )}
      </div>
      {history.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline decoration-line underline-offset-4">History</summary>
          <ul className="-mx-4 divide-y divide-soft">
            {history.map((tx) => <TransactionRow key={tx.id} tx={tx} showDay onOpen={(tx) => onSheet({ tx })} />)}
          </ul>
        </details>
      )}
    </article>
  )
}

export default function Goals() {
  const { goals, transactions } = useOwl()
  const [sheet, setSheet] = useState(null)
  const { hash } = useLocation()
  const close = () => setSheet(null)
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  // Archived goals stay hidden unless money came back to them.
  const shown = goals
    .filter((g) => g.status !== 'archived' || goalBalance(transactions, g.id) > 0)
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || byPriority(a, b))

  return (
    <Page wide title="Goals" tabs={PLAN} mood={shown.length ? undefined : 'thinking'}>
      <div className={shown.length ? 'cards' : ''}>
        {shown.length ? (
          <>
            <Button look="secondary" className="col-span-full" onClick={() => setSheet({ create: true })}>New goal</Button>
            {shown.map((goal) => <Goal key={goal.id} goal={goal} onSheet={setSheet} />)}
          </>
        ) : (
          <EmptyState title="Save for something" action={<Button onClick={() => setSheet({ create: true })}>New goal</Button>}>
            Name it, then set money aside a little at a time. Owllet keeps it out of what is safe to spend.
          </EmptyState>
        )}
      </div>
      {sheet?.create && <GoalForm onClose={close} />}
      {sheet?.edit && <GoalForm goal={sheet.edit} onClose={close} />}
      {sheet?.move && <GoalMoveForm goal={sheet.move} adding={sheet.adding} onClose={close} />}
      {sheet?.buyFrom && <TransactionForm buyFrom={sheet.buyFrom} onClose={close} />}
      {sheet?.tx && <TransactionForm tx={sheet.tx} onClose={close} />}
    </Page>
  )
}
