import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const safe = (page) => page.getByTestId('safe-to-spend')
const PAYDAY = '2027-01-15T10:00:00+08:00'

test('shows the design example', async ({ page }) => {
  await open(page, example())
  await expect(safe(page)).toHaveText('₱4,500')
  await expect(page.getByText('Safe to spend until payday')).toBeVisible()
  const overview = page.getByRole('region', { name: 'Overview' })
  await expect(overview.getByText('Internet')).toBeVisible()
  await expect(overview.getByText('due Jan 10')).toBeVisible()
  await expect(page.getByText('₱3,000 of ₱10,000')).toBeVisible()
})

test('double tapping Yes records one salary', async ({ page }) => {
  await open(page, { ...example(), now: PAYDAY })
  await expect(page.getByText('Did your salary arrive?')).toBeVisible()
  await expect(page.getByLabel('Amount received')).toHaveValue('15000')
  await page.getByRole('button', { name: 'Yes, it arrived' }).dblclick()
  await expect(page.getByText('Did your salary arrive?')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱19,500')
  await expect(page.getByText('set some aside')).toBeVisible()
})

test('Not yet hides the question until tomorrow', async ({ page }) => {
  await open(page, { ...example(), now: PAYDAY })
  await page.getByRole('button', { name: 'Not yet' }).click()
  await expect(page.getByText('Did your salary arrive?')).toHaveCount(0)
  await page.clock.fastForward('15:00:00')
  await expect(page.getByText('Did your salary arrive?')).toBeVisible()
})

test("Didn't happen closes the payday", async ({ page }) => {
  await open(page, { ...example(), now: PAYDAY })
  await page.getByRole('button', { name: "Didn't happen" }).click()
  await expect(page.getByText('Did your salary arrive?')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱4,500')
})

test('a salary already in the balance is not counted twice', async ({ page }) => {
  const data = example()
  data.transactions[0].date = '2027-01-16'
  await open(page, { ...data, now: '2027-01-17T10:00:00+08:00' })
  await expect(page.getByLabel('Already included in the ₱12,000 you entered on Jan 16')).toBeChecked()
  await page.getByRole('button', { name: 'Yes, it arrived' }).click()
  await expect(page.getByText('Did your salary arrive?')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱4,500')
})

test('being short is explained with two ways out', async ({ page }) => {
  const data = example()
  data.transactions[0].amount = 670000
  await open(page, data)
  await expect(page.getByText('₱800 short until payday')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Review bills' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Move money from a goal' })).toBeVisible()
  await expect(page.getByText('a day for')).toHaveCount(0)
})

test('cash below zero offers a correction', async ({ page }) => {
  const data = example()
  data.transactions.push(tx('expense', 1300000, { checkId: 'c1', category: 'food' }))
  await open(page, data)
  await page.getByRole('button', { name: 'Correct my balance' }).click()
  await page.getByLabel('How much money do you have right now?').fill('8000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(safe(page)).toHaveText('₱500')
})

test('irregular pay looks 30 days ahead', async ({ page }) => {
  await open(page, { ...example(), settings: { paySchedules: [] } })
  await expect(page.getByText('Safe to spend for the next 30 days')).toBeVisible()
})

test('month totals and the tightest budget', async ({ page }) => {
  const data = example()
  data.transactions.push(tx('expense', 80000, { checkId: 'c1', category: 'food', description: 'Groceries' }))
  data.budgets = [{ id: 'food', limit: 100000, createdAt: 1, updatedAt: 1 }]
  await open(page, data)
  await expect(page.getByRole('region', { name: 'Overview' }).getByText('₱200 left for Food this month')).toBeVisible()
  await expect(page.getByText('Groceries')).toBeVisible()
})

test('asks for a backup, and Later hides it for a week', async ({ page }) => {
  const settings = { firstUsedOn: '2026-12-20', lastChangeAt: 5 }
  await open(page, { ...example(), settings })
  await expect(page.getByText('Back up your records')).toBeVisible()
  await page.getByRole('button', { name: 'Later' }).click()
  await expect(page.getByText('Back up your records')).toHaveCount(0)
})

test('the owl is called Diggy', async ({ page }) => {
  await open(page, { ...example(), now: PAYDAY })
  await expect(page.getByText('Diggy counts it once you say it arrived.')).toBeVisible()
})

for (const answer of ['Yes, it arrived', "Didn't happen"]) {
  test(`a double tap answers one payday only: ${answer}`, async ({ page }) => {
    await open(page, { ...example(), now: '2027-01-30T10:00:00+08:00' })
    await expect(page.getByText('Your Jan 15 payday')).toBeVisible()
    await page.getByRole('button', { name: answer }).click()
    await expect(page.getByText('Your Jan 30 payday')).toBeVisible()
    await page.getByRole('button', { name: answer }).click()
    await page.waitForTimeout(300)
    await expect(page.getByText('Your Jan 30 payday')).toBeVisible()
  })
}
