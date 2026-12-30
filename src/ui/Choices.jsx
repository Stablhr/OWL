// A group of radio buttons drawn as tappable chips.
export default function Choices({ legend, name, options, value, onChange, error, hideLegend }) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className={hideLegend ? 'sr-only' : 'mb-1 text-sm font-semibold'}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ id, label }) => (
          <label key={id} className="relative flex min-h-11 cursor-pointer items-center rounded-xl border border-line px-3.5 font-semibold has-checked:border-action has-checked:bg-action has-checked:text-on-action has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--action)">
            <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} className="absolute inset-0 cursor-pointer opacity-0" />
            {label}
          </label>
        ))}
      </div>
      {error && <p id={`${name}-error`} role="alert" className="mt-1 text-sm font-semibold text-alert">{error}</p>}
    </fieldset>
  )
}
