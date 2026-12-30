// A bar only. Always show the numbers in text beside it.
export default function Progress({ percent, tone = 'leaf' }) {
  const fill = { leaf: 'bg-leaf', gold: 'bg-gold', alert: 'bg-alert' }[tone]
  return (
    <div aria-hidden className="h-3 overflow-hidden rounded-full border border-line bg-soft">
      <div className={`h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none ${fill}`} style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  )
}
