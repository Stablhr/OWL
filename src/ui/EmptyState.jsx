import PetDiggy from '../owl/PetDiggy.jsx'
import JungleScene from './JungleScene.jsx'

export default function EmptyState({ title, children, action }) {
  return (
    <section data-scene className="overflow-hidden rounded-3xl bg-card text-center">
      <div className="relative h-44">
        <JungleScene className="absolute inset-0 size-full" />
        <PetDiggy mood="thinking" size={104} className="absolute bottom-2 left-1/2 -translate-x-1/2" />
      </div>
      <div className="space-y-3 p-5">
        <h2 className="font-display text-xl font-medium">{title}</h2>
        <p className="text-quiet">{children}</p>
        {action}
      </div>
    </section>
  )
}
