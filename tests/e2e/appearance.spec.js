import { test, expect } from '@playwright/test'
import { example, open } from './helpers.js'

const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
const at = (time) => `2027-01-06T${time}:00+08:00`
const looks = (page, theme, sky) => Promise.all([
  expect(page.locator('html')).toHaveAttribute('data-theme', theme),
  expect(page.locator('html')).toHaveAttribute('data-sky', sky),
])

test('someone new gets Time of day, on the first screen and after setup', async ({ page }, info) => {
  await page.clock.install({ time: new Date(at('20:00')) })
  await page.goto('/')
  await looks(page, 'dark', 'evening')
  if (info.project.name === 'iphone') await button(page, 'Continue without installing').click()
  for (let i = 0; i < 3; i++) await button(page, 'Skip this step').click()
  await button(page, 'Finish').click()
  await expect(page.getByRole('heading', { name: 'Good evening' })).toBeVisible()
  await looks(page, 'dark', 'evening')
  await page.goto('/settings')
  await expect(page.getByRole('radio', { name: 'Time of day' })).toBeChecked()
})

test('someone on "Same as device" keeps it after updating', async ({ page }) => {
  await open(page, { ...example(), path: '/settings', now: at('20:00') })
  await looks(page, 'light', 'afternoon')
  await expect(page.getByRole('radio', { name: 'Same as device' })).toBeChecked()
})

test('at 6 pm the colors change while an expense form keeps its text and focus', async ({ page }) => {
  await open(page, { ...example(), now: at('17:59'), settings: { theme: 'time' } })
  await looks(page, 'light', 'afternoon')
  await button(page, 'Add').click()
  const amount = page.getByLabel('Amount')
  await amount.fill('250')
  await page.clock.runFor(120_000)
  await looks(page, 'dark', 'evening')
  await expect(amount).toHaveValue('250')
  await expect(amount).toBeFocused()
})

test('coming back after hours in the background shows the right time', async ({ page }) => {
  await open(page, { ...example(), now: at('08:00'), settings: { theme: 'time' } })
  await looks(page, 'light', 'morning')
  await page.clock.setSystemTime(new Date(at('19:00')))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await looks(page, 'dark', 'evening')
  await expect(page.getByRole('heading', { name: 'Good evening, Ana' })).toBeVisible()
})

test('each appearance can be chosen by keyboard, and stays after reopening', async ({ page }) => {
  await open(page, { ...example(), path: '/settings', now: at('09:00'), settings: { theme: 'time' } })
  await page.getByRole('radio', { name: 'Time of day' }).focus()
  for (const [name, theme, sky] of [['Light', 'light', 'morning'], ['Dark', 'dark', 'evening'], ['Same as device', 'light', 'morning']]) {
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name })).toBeChecked()
    await looks(page, theme, sky)
  }
  await page.getByRole('radio', { name: 'Dark' }).check()
  await looks(page, 'dark', 'evening')
  await page.reload()
  await looks(page, 'dark', 'evening')
})

test('2 am says "Good evening"', async ({ page }) => {
  await open(page, { ...example(), now: at('02:00') })
  await expect(page.getByRole('heading', { name: 'Good evening, Ana' })).toBeVisible()
})
