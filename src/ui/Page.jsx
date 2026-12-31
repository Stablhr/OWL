import Fireflies from '../forest/Fireflies.jsx'
import PetDiggy from '../owl/PetDiggy.jsx'
import JungleScene from './JungleScene.jsx'
import { useOwl } from './owlData.js'
import Tabs from './Tabs.jsx'

// A page under a short band of forest, with Diggy looking over its edge. `tabs` are the pages beside this one.
// A `wide` page fills a computer's screen. The others keep to a width that is easy to read.
export default function Page({ title, tabs, mood, wide, children }) {
  const { diggyMoves } = useOwl().settings
  return (
    <div className={wide ? '' : 'mx-auto max-w-2xl'}>
      <header
        data-still={diggyMoves ? undefined : ''}
        className="forest relative isolate -mx-4 -mt-[max(1rem,env(safe-area-inset-top))] mb-5 flex flex-col items-start overflow-hidden pt-[max(0.75rem,env(safe-area-inset-top))] pr-17 pl-3 md:mx-0 md:mt-0 md:rounded-3xl md:pr-3"
      >
        <JungleScene className="absolute inset-0 -z-1 size-full" />
        <span className="absolute inset-0 -z-1"><Fireflies count={8} /></span>
        <h1 className={tabs ? 'sr-only' : 'rounded-2xl bg-[#fff8e4] px-4 py-1.5 font-display text-2xl font-medium text-[#173b2a]'}>{title}</h1>
        {tabs && <Tabs label="On this page" items={tabs.map((tab) => ({ ...tab, current: tab.label === title }))} />}
        <PetDiggy mood={mood} size={144} className="mt-2 -mb-[62px] ml-[calc(50%+1.75rem)] -translate-x-1/2 md:ml-[50%]" />
      </header>
      {children}
    </div>
  )
}
