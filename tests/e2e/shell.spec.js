import { test, expect } from '@playwright/test'
import { open } from './helpers.js'

test('phone has a bottom bar that reaches every page', async ({ page }) => {
  await open(page)
  const bar = page.getByRole('navigation', { name: 'Main' })
  await expect(bar.getByRole('link')).toHaveText(['Home', 'List', 'Goals', 'Plan'])
  await expect(bar.getByRole('button', { name: 'Add' })).toBeVisible()
  const box = await bar.boundingBox()
  expect(box.y + box.height).toBeCloseTo(page.viewportSize().height, 0)
  for (const [link, title] of [['List', 'Transactions'], ['Goals', 'Goals'], ['Plan', 'Plan']]) {
    await bar.getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible()
})

test('desktop has a left sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  const box = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
  expect(box.x).toBe(0)
  expect(box.width).toBeLessThan(300)
  await expect(page.getByRole('link', { name: 'Settings' })).toBeVisible()
})

test('touch targets are at least 44px', async ({ page }) => {
  await open(page)
  for (const control of await page.locator('a:visible:not([href="#main"]), button:visible').all()) {
    const { width, height } = await control.boundingBox()
    expect(Math.min(width, height), await control.innerText()).toBeGreaterThanOrEqual(44)
  }
})

test('the date changes when midnight passes', async ({ page }) => {
  await open(page, { now: '2027-01-06T23:59:00+08:00' })
  await expect(page.getByText('Wednesday, January 6')).toBeVisible()
  await page.clock.fastForward('02:00')
  await expect(page.getByText('Thursday, January 7')).toBeVisible()
})

test('Add opens and closes by keyboard, and focus returns', async ({ page }) => {
  await open(page)
  const add = page.getByRole('button', { name: 'Add', exact: true })
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Add' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(add).toBeFocused()
})

test('a new user starts at the welcome page', async ({ page }) => {
  await page.goto('/goals')
  await expect(page).toHaveURL('/welcome')
})
