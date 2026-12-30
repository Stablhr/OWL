export default function Page({ title, action, children }) {
  return (
    <>
      <header className="mb-5 flex min-h-11 items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-medium">{title}</h1>
        {action}
      </header>
      {children}
    </>
  )
}
