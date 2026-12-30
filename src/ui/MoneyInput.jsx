import { formatAmount, minorUnits, parseAmount } from '../money/amount.js'
import Field from './Field.jsx'
import { messageFor } from './messages.js'

const symbolOf = (currency) => formatAmount(0, currency).replace(/[\d.,\s]/g, '')

// Plain digits for editing an amount that is already saved.
export const amountText = (minor, currency) => {
  if (minor === null || minor === undefined) return ''
  const units = minorUnits(currency)
  return (minor / units).toFixed(minor % units ? Math.log10(units) : 0)
}

// Phones in some regions have a comma key and no dot, so there "12,50" means 12.50.
const COMMA_CENTS = new Intl.NumberFormat().format(1.5).includes(',')

// Reads a form's amount: { value } or { error } with words to show. An empty optional amount is null.
export function readAmount(text, currency, { optional = false, allowZero = false } = {}) {
  const result = parseAmount(COMMA_CENTS ? text.replace(/^(\D*\d+),(\d{1,2})$/, '$1.$2') : text, currency)
  if (result.ok) return { value: result.value }
  if (optional && result.reason === 'empty') return { value: null }
  if (allowZero && result.reason === 'zero') return { value: 0 }
  return { error: messageFor(result.reason) }
}

export default function MoneyInput({ currency, value, onChange, ...props }) {
  return (
    <Field
      prefix={symbolOf(currency)} inputMode="decimal" autoComplete="off" value={value}
      onChange={(e) => onChange(e.target.value)} {...props}
    />
  )
}
