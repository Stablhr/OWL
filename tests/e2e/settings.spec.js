import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { example, open } from './helpers.js'

const button = (page, name) => page.getByRole('button', { name, exact: true })
const settings = (page, data = example()) => open(page, { ...data, path: '/settings' })
const choose = (page, contents) =>
  page.getByLabel('Choose a backup file').setInputFiles({ name: 'owl.json', mimeType: 'application/json', buffer: Buffer.from(contents) })

async function exported(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Export a backup').click()])
  expect(download.suggestedFilename()).toBe('owllet-backup-2027-01-06.json')
  return readFileSync(await download.path(), 'utf8')
}

test('export, reset, then restore on a fresh start', async ({ page }, info) => {
  await settings(page)
  await expect(page.getByText('No backup yet')).toBeVisible()
  await expect(page.getByText('Anyone who has the file can read it')).toBeVisible()
  const file = await exported(page)
  await expect(page.getByText('Last backup: Jan 6, 2027')).toBeVisible()

  await button(page, 'Erase everything').click()
  const erase = button(page, 'Erase it all')
  await expect(erase).toBeDisabled()
  await page.getByLabel('Type RESET to confirm').fill('RESET')
  await erase.click()
  await expect(page).toHaveURL('/welcome')

  if (info.project.name === 'iphone') await button(page, 'Continue without installing').click()
  await button(page, 'I have a backup file').click()
  await choose(page, file)
  await expect(page.getByText('2 records, 1 goal, 1 bill and 0 budgets')).toBeVisible()
  await button(page, 'Restore this backup').click()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')
  await page.reload()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')
})

test('restoring over records warns first, and a damaged file changes nothing', async ({ page }) => {
  await settings(page)
  const file = JSON.parse(await exported(page))
  await button(page, 'Restore a backup').click()
  await choose(page, 'hello')
  await expect(page.getByText('This is not an Owllet backup file.')).toBeVisible()
  await choose(page, JSON.stringify({ ...file, tables: { ...file.tables, goals: [] } }))
  await expect(page.getByText('This backup is damaged, so nothing was changed.')).toBeVisible()
  await expect(button(page, 'Restore this backup')).toHaveCount(0)

  file.tables.transactions[0].amount = file.tables.transactions[0].type === 'balance_check' ? 2200000 : 300000
  await choose(page, JSON.stringify(file))
  await expect(page.getByText('It replaces everything in Owllet now.')).toBeVisible()
  await expect(button(page, 'Export what I have now')).toBeVisible()
  await button(page, 'Restore this backup').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('currency is locked with a reason', async ({ page }) => {
  await settings(page)
  await expect(page.getByLabel('Currency')).toBeDisabled()
  await expect(page.getByText('Owllet does not convert money')).toBeVisible()
})

test('names are saved', async ({ page }) => {
  await settings(page)
  await page.getByLabel('Your name').fill('Carlo')
  await button(page, 'Save names').click()
  await expect(page.getByRole('status')).toHaveText('Saved')
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByRole('heading', { name: 'Good morning, Carlo' })).toBeVisible()
})

test('theme follows the device until one is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await settings(page)
  const theme = page.locator('html')
  await expect(theme).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(theme).toHaveAttribute('data-theme', 'light')
  await page.getByRole('radio', { name: 'Dark' }).click()
  await expect(theme).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(theme).toHaveAttribute('data-theme', 'dark')
})

test('pay schedule, budget week and notice level', async ({ page }) => {
  await settings(page)
  await expect(page.getByText('Next payday: Jan 15')).toBeVisible()
  await button(page, 'Change pay schedule').click()
  await page.getByLabel('How often are you paid?').selectOption('weekly')
  await page.getByLabel('Next payday').fill('2027-01-08')
  await button(page, 'Save').click()
  await expect(page.getByText('Next payday: Jan 8')).toBeVisible()
  await page.getByLabel('Budgets restart').selectOption('weekly')
  await page.getByLabel('Tell me when a budget reaches').selectOption('60')
  await expect(page.getByLabel('Budgets restart')).toHaveValue('weekly')
  await expect(page.getByLabel('Tell me when a budget reaches')).toHaveValue('60')
  await page.reload()
  await expect(page.getByLabel('Budgets restart')).toHaveValue('weekly')
  await expect(page.getByLabel('Tell me when a budget reaches')).toHaveValue('60')
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page.getByText('for 2 days')).toBeVisible() // through Jan 7, before the bill on Jan 10
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱9,000')
})

test('says whether the browser protects the records', async ({ page }) => {
  await settings(page)
  await expect(page.getByText(/Your browser (has agreed|has not agreed|can't say)/)).toBeVisible()
})

test('restoring refreshes the fields and asks the browser to keep the records', async ({ page }) => {
  await page.addInitScript(() => {
    window.asked = 0
    if (!window.StorageManager) return
    // On the prototype: Safari can drop changes made to navigator.storage itself.
    StorageManager.prototype.persisted = async () => false
    StorageManager.prototype.persist = async () => (window.asked++, false)
  })
  await settings(page)
  await expect(page.getByLabel('Your name')).toHaveValue('Ana')
  const file = JSON.parse(await exported(page))
  Object.assign(file.tables.settings[0], { nickname: 'Ben', usualPay: 2000000 })
  if (await page.evaluate(() => Boolean(navigator.storage))) await expect.poll(() => page.evaluate(() => window.asked)).toBeGreaterThan(0)
  await button(page, 'Restore a backup').click()
  await choose(page, JSON.stringify(file))
  await button(page, 'Restore this backup').click()
  await expect(page.getByLabel('Your name')).toHaveValue('Ben')
  await expect(page.getByLabel('Usual pay')).toHaveValue('20000')
})

test('a failed export says so inside the open form', async ({ page }) => {
  await settings(page)
  await button(page, 'Erase everything').click()
  await page.evaluate(() => (URL.createObjectURL = () => { throw new Error('full') }))
  await page.evaluate(() => (navigator.canShare = () => false))
  await button(page, 'Export a backup first').click()
  await expect(page.getByRole('dialog').getByText("Owllet couldn't create the backup file.")).toBeVisible()
})

test('closing the file picker keeps the restore form open', async ({ page }) => {
  await settings(page)
  await button(page, 'Restore a backup').click()
  await page.getByLabel('Choose a backup file').dispatchEvent('cancel', { bubbles: true, cancelable: true })
  await page.waitForTimeout(200)
  await expect(page.getByRole('dialog')).toBeVisible()
})
