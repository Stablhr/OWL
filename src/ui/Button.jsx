const LOOKS = {
  primary: 'bg-action text-on-action active:opacity-80',
  secondary: 'border border-line bg-card text-ink active:bg-soft',
  quiet: 'text-ink underline decoration-line underline-offset-4 active:bg-soft',
  danger: 'border border-alert text-alert active:bg-soft',
}

export default function Button({ look = 'primary', className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-4 py-2 font-semibold disabled:opacity-60 ${LOOKS[look]} ${className}`}
      {...props}
    />
  )
}
