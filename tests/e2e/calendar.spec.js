import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const days = (page) => page.getByRole('grid')
const day = (page, name) => days(page).getByRole('button', { name })
const chosen = (page) => page.getByRole('region', { name: 'Chosen day' })
const button = (page, name) => page.getByRole('button', { name, exact: true }).first()

const month = (...more) => {
  const data = example()
  data.transactions.push(
    tx('expense', 25000, { checkId: 'c1', category: 'food', description: 'Lunch', date: '2027-01-05' }),
    tx('goal_in', 30000, { goalId: 'g1', date: '2027-01-05' }),
    tx('expense', 9000, { checkId: 'c1', category: 'transport', description: 'Bus', date: '2027-01-06' }),
    ...more,
  )
  return data
}
const show = (page, ...more) => open(page, { ...month(...more), path: '/calendar' })

test('opens on this month with today chosen, and shows its records', async ({ page }) => {
  await show(page)
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible()
  await expect(chosen(page).getByRole('heading', { name: 'Wednesday, January 6' })).toBeVisible()
  await expect(chosen(page).getByRole('listitem')).toHaveText([/Bus.*₱90/])
  await expect(page.getByTestId('month-spent')).toHaveText('Spent₱340')
  await expect(page.getByTestId('month-saved')).toHaveText('Saved₱3,300')
})

test('a day says what was spent and saved, and opens its records', async ({ page }) => {
  await show(page)
  await day(page, 'January 5, spent ₱250, saved ₱300').click()
  await expect(chosen(page).getByRole('listitem')).toHaveCount(2)
  await expect(chosen(page).getByText('Spent ₱250, saved ₱300')).toBeVisible()
  await day(page, 'January 3, nothing recorded').click()
  await expect(chosen(page).getByText('Nothing recorded')).toBeVisible()
})

test('refunds above spending say "back", and moving more out than in says "Moved back"', async ({ page }) => {
  await show(page, tx('refund', 5000, { checkId: 'c1', category: 'food', date: '2027-01-02' }), tx('goal_out', 350000, { goalId: 'g1', date: '2027-01-02' }))
  await expect(day(page, 'January 2, ₱50 back, ₱3,500 moved back from goals')).toContainText('50 back')
  await expect(page.getByTestId('month-saved')).toHaveText('Moved back₱200')
})

test('"Add for this day" records on that day, and is not offered for tomorrow', async ({ page }) => {
  await show(page)
  await day(page, /^January 3,/).click()
  await button(page, 'Add for this day').click()
  await expect(page.getByLabel('Date')).toHaveValue('2027-01-03')
  await expect(page.getByLabel('Already included in the ₱12,000 you entered on Jan 4')).toBeChecked()
  await page.getByLabel('Amount', { exact: true }).fill('100')
  await page.getByRole('radio', { name: 'Food' }).check()
  await button(page, 'Save').click()
  await expect(day(page, 'January 3, spent ₱100')).toBeVisible()
  await day(page, /^January 7,/).click()
  await expect(button(page, 'Add for this day')).toHaveCount(0)
})

test('months can be browsed, but not past the last one with records', async ({ page }) => {
  await show(page)
  await expect(button(page, 'Next month')).toBeDisabled()
  await button(page, 'Previous month').click()
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible()
  await button(page, 'Today').click()
  await expect(chosen(page).getByRole('heading', { name: 'Wednesday, January 6' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible()
})

test('later records can be reached', async ({ page }) => {
  await show(page, tx('expense', 100, { checkId: 'c1', category: 'food', date: '2027-02-10' }))
  await button(page, 'Next month').click()
  await expect(day(page, 'February 10, spent ₱1')).toBeVisible()
  await expect(button(page, 'Next month')).toBeDisabled()
})

test('arrow keys move between days, and Tab leaves the month in one step', async ({ page }, info) => {
  await show(page)
  await day(page, /^January 6,/).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(day(page, /^January 5,/)).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(day(page, /^January 12,/)).toBeFocused()
  await expect(chosen(page).getByRole('heading', { name: 'Tuesday, January 12' })).toBeVisible()
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown')
  await expect(day(page, /^January 26,/)).toBeFocused()
  if (info.project.name === 'iphone') return // Safari skips buttons on Tab
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => Boolean(document.activeElement.closest('[role=grid]')))).toBe(false)
})

test('editing a record updates its day', async ({ page }) => {
  await show(page)
  await chosen(page).getByRole('button', { name: /Bus/ }).click()
  await page.getByLabel('Amount', { exact: true }).fill('120')
  await button(page, 'Save').click()
  await expect(day(page, 'January 6, spent ₱120')).toBeVisible()
})

for (const [width, size] of [[320, 100], [390, 200]]) {
  test(`fits ${width} px with text at ${size}%`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await show(page, tx('expense', 9999900, { checkId: 'c1', category: 'food', date: '2027-01-04' }), tx('goal_in', 9999900, { goalId: 'g1', date: '2027-01-02' }))
    await expect(days(page)).toBeVisible()
    await page.addStyleTag({ content: `html { font-size: ${size}% }` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    const clipped = await days(page).getByRole('button').evaluateAll((all) => all.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent))
    expect(clipped).toEqual([])
    const broken = await days(page).locator('button > .tabular').evaluateAll((all) => all.filter((el) => el.getClientRects().length > 1 || el.offsetHeight > 20).map((el) => el.textContent))
    if (size === 100) expect(broken).toEqual([]) // at 200% a long number may take two lines
    expect((await day(page, /^January 4,/).boundingBox()).height).toBeGreaterThanOrEqual(44)
  })
}

test('an address can name the day to open', async ({ page }) => {
  await open(page, { ...month(), path: '/calendar?day=2027-01-02' })
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible()
  await expect(chosen(page).getByRole('heading', { name: 'Saturday, January 2' })).toBeVisible()
  await expect(days(page).getByRole('button', { pressed: true })).toHaveAccessibleName(/January 2, /)
  for (const wrong of ['2027-02-31', 'hello']) {
    await page.goto(`/calendar?day=${wrong}`)
    await expect(chosen(page).getByRole('heading', { name: 'Wednesday, January 6' })).toBeVisible()
  }
})
