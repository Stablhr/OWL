import { Link } from 'react-router'

export const MONEY = [{ to: '/calendar', label: 'Calendar' }, { to: '/transactions', label: 'List' }]
export const FOREST = [{ to: '/forest', label: 'Forest' }, { to: '/forest/map', label: 'Map' }]
export const PLAN = [{ to: '/goals', label: 'Goals' }, { to: '/plan', label: 'Budget' }, { to: '/plan?tab=bills', label: 'Bills' }]

export default function Tabs({ label, items }) {
  return (
    <nav aria-label={label} className="flex max-w-full flex-wrap rounded-3xl bg-[#fff8e4] p-1 text-[#173b2a]">
      {items.map(({ to, label, current }) => (
        <Link
          key={to} to={to} aria-current={current ? 'page' : undefined}
          className="flex min-h-11 flex-1 items-center justify-center rounded-3xl px-4 font-semibold aria-[current=page]:bg-[#244e35] aria-[current=page]:text-white"
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
