import { useState } from 'react'
import { Link } from 'react-router'
import Fireflies from '../forest/Fireflies.jsx'
import { mapFor } from '../forest/map.js'
import MapScene from '../forest/MapScene.jsx'
import GoalForm from '../forms/GoalForm.jsx'
import GoalMoveForm from '../forms/GoalMoveForm.jsx'
import Button from '../ui/Button.jsx'
import { useMoney, useOwl } from '../ui/owlData.js'
import Tabs, { FOREST } from '../ui/Tabs.jsx'

const days = (n) => `${n} ${n === 1 ? 'day' : 'days'} of saving`

function sayingFor({ status }, { toNext }, money) {
  if (status === 'paused') return 'Paused'
  if (!toNext) return 'We reached your tree!'
  return `${toNext.days ? days(toNext.days).replace(' ', ' more ') : money(toNext.amount)} to the next stop.`
}

export default function ForestMap() {
  const { forest, goals, transactions, settings } = useOwl()
  const money = useMoney()
  const [chosen, setChosen] = useState(null)
  const [sheet, setSheet] = useState(null)
  const { trees, grove } = forest
  // The first one until another is chosen, and again if the chosen one is finished or deleted.
  const tree = trees.find(({ id }) => id === chosen) ?? trees[0]
  const map = mapFor(tree ?? { target: 100 }, transactions)

  return (
    <section
      aria-label="Map" data-still={settings.diggyMoves ? undefined : ''}
      className="forest relative isolate -mx-4 -mt-[max(1rem,env(safe-area-inset-top))] -mb-[calc(7rem+env(safe-area-inset-bottom))] flex min-h-dvh flex-col gap-3 overflow-clip bg-(--scene-hill) p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:mx-0 md:my-0 md:min-h-[calc(100dvh-5rem)] md:pt-3 md:pb-3 md:rounded-3xl"
    >
      <h1 className="sr-only">Map</h1>
      <div className="self-start pr-14"><Tabs label="On this page" items={FOREST.map((tab) => ({ ...tab, current: tab.label === 'Map' }))} /></div>

      {trees.length > 1 && (
        <fieldset className="-mx-3 min-w-0">
          <legend className="sr-only">Goal</legend>
          <div className="flex gap-2 overflow-x-auto px-3 py-1">
            {trees.map(({ id, name }) => (
              <label key={id} className="relative flex min-h-11 max-w-44 shrink-0 cursor-pointer items-center rounded-full bg-[#fff8e4] px-4 font-semibold text-[#173b2a] has-checked:bg-[#244e35] has-checked:text-white has-focus-visible:outline-3 has-focus-visible:-outline-offset-4 has-focus-visible:outline-[#b7c94a]">
                <input type="radio" name="goal" checked={id === tree.id} onChange={() => setChosen(id)} className="absolute inset-0 cursor-pointer opacity-0" />
                <span className="truncate">{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {tree && (
        <p className="sr-only">
          {tree.name}, {tree.target ? `${tree.percent} percent` : days(map.days)}, {map.reached} of 4 stops reached
        </p>
      )}
      <div className="flex flex-1 flex-col justify-center">
        <MapScene map={map} tree={tree} line={tree && sayingFor(tree, map, money)} room={trees.length > 1 ? '19.25rem' : '15.25rem'} />
      </div>

      <span className="absolute inset-0 -z-1"><Fireflies /></span>

      <div className="map-bar flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-card px-4 py-2.5">
        {tree ? (
          <>
            <p className="min-w-0 flex-1 basis-40">
              <b className="block truncate">{tree.name}</b>
              <span className="tabular">{tree.target ? `${money(tree.balance)} of ${money(tree.target)}` : `${money(tree.balance)} saved`}</span>
            </p>
            {map.toNext || !tree.target ? (
              <Button aria-label={`Add money to ${tree.name}`} onClick={() => setSheet({ add: goals.find(({ id }) => id === tree.id) })}>Add</Button>
            ) : (
              <Link to={`/goals#goal-${tree.id}`} className="inline-flex min-h-11 items-center rounded-xl bg-action px-4 font-semibold text-on-action">Open goal</Link>
            )}
          </>
        ) : (
          <Button className="w-full" onClick={() => setSheet({ plant: true })}>{grove.length ? 'Plant a new tree' : 'Plant your first tree'}</Button>
        )}
      </div>
      {sheet?.add && <GoalMoveForm goal={sheet.add} adding onClose={() => setSheet(null)} />}
      {sheet?.plant && <GoalForm onClose={() => setSheet(null)} />}
    </section>
  )
}
