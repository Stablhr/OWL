import { useId } from 'react'

const BOX = 'min-h-12 w-full min-w-0 rounded-xl border border-line bg-card px-3 text-base text-ink'

// Wraps one input, select or textarea with its label, hint and error.
export default function Field({ label, hint, error, as: Tag = 'input', className = '', children, prefix, ...props }) {
  const id = useId()
  const notes = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <div className="relative">
        {prefix && (
          <span aria-hidden className="absolute inset-y-0 left-3 flex items-center text-quiet">{prefix}</span>
        )}
        <Tag
          id={id}
          aria-describedby={notes}
          aria-invalid={error ? true : undefined}
          className={`${BOX} ${prefix ? 'pl-10' : ''} ${error ? 'border-2 border-alert' : ''}`}
          {...props}
        >
          {children}
        </Tag>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-quiet">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-alert">{error}</p>}
    </div>
  )
}

export function Toggle({ label, hint, checked, onChange }) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-start gap-3">
      <input
        id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-1 size-6 shrink-0 accent-(--action)"
      />
      <div>
        <label htmlFor={id} className="block py-1 font-semibold">{label}</label>
        {hint && <p id={`${id}-hint`} className="text-sm text-quiet">{hint}</p>}
      </div>
    </div>
  )
}
