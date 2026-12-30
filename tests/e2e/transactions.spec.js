import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const safe = (page) => page.getByTestId('safe-to-spend')
const add = (page) => page.getByRole('button', { name: 'Add', exact: true }).click()
const save = (page) => page.getByRole('button', { name: 'Save', exact: true }).click()

test('an expense takes an amount, a category and Save', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByLabel('Amount', { exact: true }).fill('250')
  await page.getByRole('radio', { name: 'Food' }).check()
  await save(page)
  await expect(page.getByText('Saved')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱4,250')
})

test('double tapping Save records one expense', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByLabel('Amount', { exact: true }).fill('250')
  await page.getByRole('radio', { name: 'Food' }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).dblclick()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱4,250')
})

test('missing parts are explained', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByLabel('Amount', { exact: true }).fill('12.345')
  await save(page)
  await expect(page.getByText('That has too many decimal places.')).toBeVisible()
  await expect(page.getByText('Choose a category.')).toBeVisible()
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('12.345')
})

test('an earlier date is treated as already included, unless switched off', async ({ page }) => {
  await open(page, example())
  for (const [off, expected] of [[false, '₱4,500'], [true, '₱4,400']]) {
    await add(page)
    await page.getByLabel('Amount', { exact: true }).fill('100')
    await page.getByRole('radio', { name: 'Food' }).check()
    await page.getByLabel('Date').fill('2027-01-03')
    const included = page.getByLabel('Already included in the ₱12,000 you entered on Jan 4')
    await expect(included).toBeChecked()
    if (off) await included.uncheck()
    await save(page)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(safe(page)).toHaveText(expected)
  }
})

test('a salary typed in the form settles the payday', async ({ page }) => {
  await open(page, { ...example(), now: '2027-01-15T10:00:00+08:00' })
  await expect(page.getByText('Did your salary arrive?')).toBeVisible()
  await add(page)
  await page.getByRole('radio', { name: 'Income' }).check()
  await page.getByLabel('Amount', { exact: true }).fill('15000')
  await page.getByRole('radio', { name: 'Salary' }).check()
  await expect(page.getByLabel('This is my Jan 15 pay')).toBeChecked()
  await save(page)
  await expect(page.getByText('Did your salary arrive?')).toHaveCount(0)
  await expect(safe(page)).toHaveText('₱19,500')
})

test('a failed save keeps what was typed', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByLabel('Amount', { exact: true }).fill('250')
  await page.getByRole('radio', { name: 'Food' }).check()
  await page.evaluate(() => {
    IDBObjectStore.prototype.add = () => {
      throw new DOMException('Disk is full', 'QuotaExceededError')
    }
  })
  await save(page)
  await expect(page.getByRole('alert')).toContainText("Owllet couldn't save this")
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('250')
  await expect(page.getByText('Saved')).toHaveCount(0)
})

test('edit, delete and undo', async ({ page }) => {
  const data = example()
  data.transactions.push(tx('expense', 20000, { checkId: 'c1', category: 'food', description: 'Lunch' }))
  await open(page, data)
  await expect(safe(page)).toHaveText('₱4,300')
  await page.getByRole('button', { name: /Lunch/ }).click()
  await page.getByLabel('Amount', { exact: true }).fill('300')
  await save(page)
  await expect(safe(page)).toHaveText('₱4,200')
  await page.getByRole('button', { name: /Lunch/ }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(safe(page)).toHaveText('₱4,500')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(safe(page)).toHaveText('₱4,200')
})

test('a refund lowers spending and is not income', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByRole('radio', { name: 'Refund' }).check()
  await page.getByLabel('Amount', { exact: true }).fill('100')
  await page.getByRole('radio', { name: 'Shopping' }).check()
  await save(page)
  await expect(safe(page)).toHaveText('₱4,600')
  await expect(page.getByRole('link', { name: /In this month/ })).toContainText('₱0')
})

test('search and filters combine, and clear', async ({ page }) => {
  const data = example()
  data.transactions.push(
    tx('expense', 100, { category: 'food', description: 'Jollibee lunch', date: '2027-01-02' }),
    tx('expense', 200, { category: 'food', description: 'Jollibee dinner', date: '2026-12-20' }),
    tx('expense', 300, { category: 'transport', description: 'Jollibee ride', date: '2027-01-02' }),
    tx('income', 400, { category: 'freelance', note: 'jollibee logo', date: '2027-01-02' }),
  )
  await open(page, { ...data, path: '/transactions' })
  const items = page.getByRole('main').getByRole('listitem')
  await expect(items).toHaveCount(6)
  await page.getByLabel('Search').fill('JOLLIBEE')
  await expect(items).toHaveCount(4)
  await page.getByRole('button', { name: 'Filters', exact: true }).click()
  await page.getByLabel('Type').selectOption('expense')
  await expect(items).toHaveCount(3)
  await page.getByLabel('Category').selectOption('food')
  await expect(items).toHaveCount(2)
  await page.getByLabel('From').fill('2027-01-01')
  await expect(items).toHaveCount(1)
  await page.getByLabel('Search').fill('zzz')
  await expect(page.getByText('Nothing matches')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(items).toHaveCount(6)
})

test('an empty list points to the first record', async ({ page }) => {
  await open(page, { path: '/transactions' })
  await page.getByRole('button', { name: 'Add your first expense' }).click()
  await expect(page.getByRole('dialog', { name: 'Add' })).toBeVisible()
})

test('the balance itself can be corrected from the list', async ({ page }) => {
  await open(page, { ...example(), path: '/transactions' })
  await page.getByRole('button', { name: /Balance entered/ }).click()
  await expect(page.getByRole('dialog')).toContainText('₱12,000')
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('Balance entered')).toHaveCount(0)
})

test('Save is on screen without scrolling', async ({ page }) => {
  await open(page, example())
  await add(page)
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeInViewport({ ratio: 1 })
})

test('a purchase deleted in another window is not saved again', async ({ page, context }) => {
  const data = example()
  data.transactions.push(
    tx('expense', 200000, { checkId: 'c1', category: 'shopping', description: 'Mouse', pairId: 'p1' }),
    tx('goal_out', 200000, { goalId: 'g1', pairId: 'p1' }),
  )
  await open(page, { ...data, path: '/transactions' })
  await page.getByRole('button', { name: /Mouse/ }).click()
  const other = await context.newPage()
  await other.clock.install({ time: new Date('2027-01-06T10:00:00+08:00') })
  await other.goto('/transactions')
  await other.getByRole('button', { name: /Mouse/ }).click()
  await other.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(other.getByRole('dialog')).toHaveCount(0)
  await other.close()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('This was deleted somewhere else')
})

test('a goal transfer that leaves too little is warned about here too', async ({ page }) => {
  await open(page, example())
  await add(page)
  await page.getByRole('radio', { name: 'Goal' }).check()
  await page.getByLabel('Amount', { exact: true }).fill('5000')
  await expect(page.getByText('you would be ₱500 short until payday')).toBeVisible()
})

test.describe('on a phone that writes cents after a comma', () => {
  test.use({ locale: 'de-DE' })
  test('12,50 is read as twelve and a half', async ({ page }) => {
    await open(page, example())
    await add(page)
    await page.getByLabel('Amount', { exact: true }).fill('12,50')
    await page.getByRole('radio', { name: 'Food' }).check()
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,487.50')
  })
})
