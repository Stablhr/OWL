import { test, expect } from '@playwright/test'
import { example, open } from './helpers.js'

const button = (page, name) => page.getByRole('button', { name, exact: true })

// Keeps every reaction Diggy shows, since most are over in under a second.
async function start(page, options = {}) {
  await page.addInitScript(() => {
    window.acts = []
    new MutationObserver((changes) => {
      for (const { type, target, addedNodes } of changes) {
        const found = type === 'attributes' ? [target] : [...addedNodes].flatMap((n) => (n.querySelectorAll ? [n, ...n.querySelectorAll('[data-act]')] : []))
        for (const el of found) if (el.dataset?.act) window.acts.push(el.dataset.act)
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-act'] })
  })
  await open(page, { ...example(), ...options })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
}
async function reacts(page, name, action) {
  await page.waitForTimeout(100)
  await page.evaluate(() => (window.acts = []))
  await action()
  await expect.poll(() => page.evaluate(() => window.acts), { message: name }).toContain(name)
}

test('Diggy is on every page', async ({ page }) => {
  await start(page)
  for (const path of ['/', '/calendar', '/transactions', '/forest', '/goals', '/plan', '/plan?tab=bills', '/settings']) {
    await page.goto(path)
    await expect(page.locator('main [data-act]:visible'), path).toHaveCount(1)
    await expect(button(page, 'Say hi to Diggy'), path).toHaveCount(1)
    if (path !== '/settings') await page.getByRole('link', { name: 'Settings' }).click({ trial: true }) // nothing covers it
  }
})

test('there is still only one Diggy when a page is empty, and he can be tapped', async ({ page }) => {
  await start(page, { transactions: [], goals: [], bills: [] })
  for (const path of ['/transactions', '/goals', '/plan', '/plan?tab=bills']) {
    await page.goto(path)
    await expect(page.locator('main [data-act]:visible'), path).toHaveCount(1)
    await expect(page.locator('main [data-act]:visible'), path).toHaveAttribute('data-mood', 'thinking')
    await reacts(page, 'giggle', () => button(page, 'Say hi to Diggy').click())
  }
})

test('he follows adding an expense from start to finish', async ({ page }) => {
  await start(page)
  await reacts(page, 'hello', () => button(page, 'Add').click())
  const amount = page.getByLabel('Amount', { exact: true })
  await reacts(page, 'oops', () => button(page, 'Save').click())
  await expect(page.getByRole('dialog').locator('[data-act]')).toHaveAttribute('data-act', 'idle') // he finishes that first
  await reacts(page, 'type', () => amount.fill('250'))
  await reacts(page, 'pick', () => page.getByRole('radio', { name: 'Food' }).check())
  await reacts(page, 'cheer', () => button(page, 'Save').click())
  await expect(page.getByRole('status').locator('[data-act]')).toBeVisible()
})

test('saving for a goal is a party', async ({ page }) => {
  await start(page, { path: '/goals' })
  await button(page, 'Add money').click()
  await page.getByLabel('How much?').fill('100')
  await reacts(page, 'party', () => button(page, 'Save').click())
})

test('a salary is a party, and paying a bill gets a salute', async ({ page }) => {
  await start(page, { now: '2027-01-15T10:00:00+08:00' })
  await reacts(page, 'party', () => button(page, 'Yes, it arrived').click())
  await page.goto('/plan?tab=bills')
  await button(page, 'Paid').click()
  await reacts(page, 'salute', () => button(page, 'Save').click())
})

test('he notices a delete and an undo', async ({ page }) => {
  await start(page, { path: '/transactions' })
  await page.getByRole('button', { name: /Added to Laptop/ }).click()
  await reacts(page, 'startled', () => button(page, 'Delete').click())
  await reacts(page, 'relief', () => button(page, 'Undo').click())
})

test('tapping Diggy, by touch or keyboard, plays a different trick each time', async ({ page }) => {
  await start(page)
  const diggy = button(page, 'Say hi to Diggy')
  await reacts(page, 'giggle', () => diggy.click())
  await page.waitForTimeout(1200)
  await diggy.focus()
  await reacts(page, 'flap', () => page.keyboard.press('Enter'))
})

test('his eyes follow', async ({ page }) => {
  await start(page)
  const eyes = page.locator('main [data-pupils]').first()
  await page.locator('main').dispatchEvent('pointerdown', { clientX: 0, clientY: 800, bubbles: true })
  await page.waitForTimeout(300)
  const gaze = () => eyes.evaluate((el) => getComputedStyle(el).transform)
  const left = await gaze()
  await page.locator('main').dispatchEvent('pointerdown', { clientX: 2000, clientY: 0, bubbles: true })
  await expect.poll(gaze).not.toBe(left)
})

test('he falls asleep when left alone, and wakes up', async ({ page }) => {
  await start(page)
  await page.waitForTimeout(900)
  await page.clock.fastForward('01:05')
  const diggy = page.locator('main [data-act]:visible')
  await expect(diggy).toHaveAttribute('data-act', 'asleep')
  await reacts(page, 'hello', () => page.locator('main').dispatchEvent('pointerdown', { clientX: 5, clientY: 5, bubbles: true }))
})

const moving = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.target.closest('[data-act]')).length)

test('he can be kept still, but his face still changes', async ({ page }) => {
  await start(page, { path: '/settings' })
  await expect.poll(() => moving(page)).toBeGreaterThan(0)
  await page.getByRole('radio', { name: 'Still' }).click()
  await expect(page.getByRole('radio', { name: 'Still' })).toBeChecked()
  await page.waitForTimeout(400)
  await button(page, 'Say hi to Diggy').click()
  await expect(page.locator('main [data-act]:visible')).toHaveAttribute('data-mood', 'happy')
  expect(await moving(page)).toBe(0)
})

test('he stays still with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await start(page)
  await button(page, 'Say hi to Diggy').click()
  await expect(page.locator('main [data-act]:visible')).toHaveAttribute('data-mood', 'happy')
  expect(await moving(page)).toBe(0)
})

test('looking around with his eyes closed causes no errors', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await start(page)
  await button(page, 'Say hi to Diggy').click()
  await expect(page.locator('main [data-act]:visible')).toHaveAttribute('data-mood', 'happy')
  await page.locator('main').dispatchEvent('pointerdown', { clientX: 0, clientY: 800, bubbles: true })
  await page.waitForTimeout(200)
  expect(errors).toEqual([])
})
