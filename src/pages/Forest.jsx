import { useState } from 'react'
import { Link } from 'react-router'
import Lanterns from '../forest/Lanterns.jsx'
import { LEVEL_ADDS } from '../forest/levels.js'
import { DAILY_LIMIT, EARNING } from '../forest/points.js'
import SceneFrame from '../forest/SceneFrame.jsx'
import Tree from '../forest/Tree.jsx'
import TreeLink from '../forest/TreeLink.jsx'
import GoalForm from '../forms/GoalForm.jsx'
import PetDiggy from '../owl/PetDiggy.jsx'
import Button from '../ui/Button.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Progress from '../ui/Progress.jsx'
import Tabs, { FOREST } from '../ui/Tabs.jsx'

// Two beside Diggy, and two more where the scene is wide enough.
const PLACES = ['left-0', 'right-0', '-left-[22%] hidden @min-[35.5rem]:flex', '-right-[22%] hidden @min-[35.5rem]:flex']

const Section = ({ title, children }) => (
  <section aria-label={title}>
    <h2 className="mb-2 font-display text-xl font-medium">{title}</h2>
    {children}
  </section>
)
const shelf = 'grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2'
const card = 'flex min-w-0 flex-col items-center rounded-2xl bg-card px-2 py-3 text-center text-sm'
const Name = ({ children }) => <b className="mt-1 w-full break-words">{children}</b>

function Count({ number, one, many }) {
  return (
    <li className="min-w-0 flex-1 wrap-anywhere rounded-2xl bg-card px-2 py-2.5 text-center text-sm">
      <b className="tabular block font-display text-2xl font-medium">{number}</b>
      {number === 1 ? one : many}
    </li>
  )
}

export default function Forest() {
  const { level, trees, grove, lanterns } = useOwl().forest
  const money = useMoney()
  const [planting, setPlanting] = useState(false)
  const next = level.number + 1

  return (
    <div className="space-y-5 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-4 lg:space-y-0">
      <div className="lg:sticky lg:top-8">
        <SceneFrame label="Your forest" className="@container -mx-4 -mt-[max(1rem,env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] md:mx-0 md:mt-0 md:rounded-3xl">
          <div className="relative mx-auto flex max-w-98 flex-col gap-2 px-3 pt-3 pb-14">
            <h1 className="sr-only">Forest</h1>
            <div className="self-start pr-14"><Tabs label="On this page" items={FOREST.map((tab) => ({ ...tab, current: tab.label === 'Forest' }))} /></div>
            <Lanterns lanterns={lanterns} className="self-start" />
            <PetDiggy mood="happy" size={210} className="mt-4 w-[58%] self-center [&_svg]:h-auto [&_svg]:w-full" />
            {trees.slice(0, PLACES.length).map((tree, i) => <TreeLink key={tree.id} tree={tree} money={money} className={`absolute bottom-15 w-[22%] ${PLACES[i]}`} />)}
          </div>
        </SceneFrame>
      </div>

      <div className="relative -mt-11 space-y-5 lg:mt-0">
        <section aria-label="Your level" className="space-y-2 rounded-3xl bg-card p-5 text-center">
          <h2 className="font-display text-2xl font-medium">{level.name}</h2>
          <p>Level {level.number}, {level.needed - level.into} points to level {next}</p>
          <Progress percent={(level.into / level.needed) * 100} />
          {LEVEL_ADDS[next] && <p className="text-sm text-quiet">Level {next} adds {LEVEL_ADDS[next]}.</p>}
        </section>

        <section aria-label="So far">
          <ul className="flex gap-2">
            <Count number={trees.length + grove.length} one="tree" many="trees" />
            <Count number={[...trees, ...grove].reduce((sum, tree) => sum + tree.fruit, 0)} one="fruit" many="fruits" />
            <Count number={lanterns.filter((lantern) => lantern.paid).length} one="lit lantern" many="lit lanterns" />
          </ul>
        </section>

        <Section title="Growing now">
          {trees.length > 0 ? (
            <div className={shelf}>
              {trees.map((tree) => (
                <Link key={tree.id} to={`/goals#goal-${tree.id}`} className={`${card} active:bg-soft`}>
                  <Tree {...tree} size={64} />
                  <Name>{tree.name}</Name>
                  <span className="tabular">{tree.target ? `${tree.percent}%` : money(tree.balance)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <Button className="w-full" onClick={() => setPlanting(true)}>{grove.length ? 'Plant a new tree' : 'Plant your first tree'}</Button>
          )}
        </Section>

        {grove.length > 0 && (
          <Section title="Finished">
            <ul className={shelf}>
              {grove.map((tree) => <li key={tree.id} className={card}><Tree {...tree} stage={5} size={64} /><Name>{tree.name}</Name></li>)}
            </ul>
          </Section>
        )}

        <section className="rounded-2xl bg-card p-4">
          <table className="w-full wrap-anywhere">
            <caption className="mb-1 text-left font-display text-xl font-medium">How to earn points</caption>
            <tbody className="divide-y divide-soft">
              {EARNING.map(({ id, label, points }) => (
                <tr key={id}>
                  <th scope="row" className="py-2 pr-4 text-left font-normal">{label}</th>
                  <td className="tabular text-right font-bold">{points}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm text-quiet">Each counts once a day, up to {DAILY_LIMIT} points a day.</p>
        </section>
      </div>
      {planting && <GoalForm onClose={() => setPlanting(false)} />}
    </div>
  )
}
