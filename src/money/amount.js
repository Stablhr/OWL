const MAX_MINOR = 99_999_999_999

const digitsOf = (currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits

export const minorUnits = (currency) => 10 ** digitsOf(currency)

const symbolsOf = (currency) =>
  ['narrowSymbol', 'symbol', 'code'].map(
    (currencyDisplay) =>
      new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay })
        .formatToParts(0)
        .find((part) => part.type === 'currency').value,
  )

export function parseAmount(text, currency) {
  let rest = text.trim()
  const symbol = symbolsOf(currency).find((s) => rest.toUpperCase().startsWith(s.toUpperCase()))
  if (symbol) rest = rest.slice(symbol.length).trim()
  if (!rest) return { ok: false, reason: 'empty' }

  const match = rest.match(/^(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/)
  if (!match || !/\d/.test(rest)) return { ok: false, reason: 'not_a_number' }

  const digits = digitsOf(currency)
  const decimals = match[2] ?? ''
  if (decimals.length > digits) return { ok: false, reason: 'too_many_decimals' }

  const value = Number(match[1].replaceAll(',', '') + decimals.padEnd(digits, '0'))
  if (value === 0) return { ok: false, reason: 'zero' }
  if (value > MAX_MINOR) return { ok: false, reason: 'too_large' }
  return { ok: true, value }
}

export function formatAmount(minor, currency) {
  const units = minorUnits(currency)
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: minor % units ? digitsOf(currency) : 0,
  }).format(minor / units)
}
