import PetDiggy from '../owl/PetDiggy.jsx'

export default function Page({ title, action, children }) {
  return (
    <div className="group/page">
      <header className="relative mb-5 flex min-h-11 items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-medium">{title}</h1>
        {action}
        {/* He perches on the first card, unless the page already shows him in an empty state. */}
        <PetDiggy size={56} className="absolute right-12 -bottom-6 group-has-data-scene/page:hidden" />
      </header>
      {children}
    </div>
  )
}
