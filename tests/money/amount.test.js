import { expect, test } from 'vitest'
import { formatAmount, minorUnits, parseAmount } from '../../src/money/amount.js'

test.each([
  ['1,250.50', 125050],
  ['₱500', 50000],
  [' 12.3 ', 1230],
  ['PHP 1,000,000', 100000000],
  ['.5', 50],
  ['999999999.99', 99999999999],
])('reads %s', (text, value) => expect(parseAmount(text, 'PHP')).toEqual({ ok: true, value }))

test.each([
  ['12.345', 'too_many_decimals'],
  ['0', 'zero'],
  ['0.00', 'zero'],
  ['', 'empty'],
  ['  ', 'empty'],
  ['-5', 'not_a_number'],
  ['1.2.3', 'not_a_number'],
  ['12,50', 'not_a_number'],
  ['.', 'not_a_number'],
  ['1e3', 'not_a_number'],
  ['1000000000', 'too_large'],
])('refuses "%s"', (text, reason) => expect(parseAmount(text, 'PHP')).toEqual({ ok: false, reason }))

test('uses the decimals of the currency', () => {
  expect(parseAmount('500', 'JPY')).toEqual({ ok: true, value: 500 })
  expect(parseAmount('1.5', 'JPY')).toEqual({ ok: false, reason: 'too_many_decimals' })
  expect([minorUnits('PHP'), minorUnits('JPY'), minorUnits('KWD')]).toEqual([100, 1, 1000])
})

test('formats money, showing centavos only when there are some', () => {
  expect(formatAmount(450000, 'PHP')).toBe('₱4,500')
  expect(formatAmount(125050, 'PHP')).toBe('₱1,250.50')
  expect(formatAmount(-80000, 'PHP')).toBe('-₱800')
})
