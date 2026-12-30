export default function EmptyState({ title, children, action }) {
  return (
    <section className="space-y-3 rounded-3xl bg-card p-6 text-center">
      <h2 className="font-display text-xl font-medium">{title}</h2>
      <p className="text-quiet">{children}</p>
      {action}
    </section>
  )
}
