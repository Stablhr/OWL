import AxeBuilder from '@axe-core/playwright'
import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const button = (page, name) => page.getByRole('button', { name, exact: true }).first()

function busy() {
  const data = example()
  data.transactions.push(
    tx('expense', 95000, { checkId: 'c1', category: 'food', description: 'Groceries' }),
    tx('income', 250000, { checkId: 'c1', category: 'other' }),
  )
  data.budgets = [
    { id: 'food', limit: 100000, createdAt: 1, updatedAt: 1 },
    { id: 'overall', limit: 90000, createdAt: 1, updatedAt: 1 },
  ]
  return data
}

const SCREENS = {
  home: ['/'], payday: ['/', null, '2027-01-15'], forest: ['/forest'], map: ['/forest/map'], calendar: ['/calendar'], list: ['/transactions', 'Filters'], goals: ['/goals'],
  budgets: ['/plan'], bills: ['/plan?tab=bills'], settings: ['/settings'],
  add: ['/', 'Add'], goalForm: ['/goals', 'New goal'], goalMove: ['/goals', 'Add money'], goalUse: ['/goals', 'Use this money'],
  budgetForm: ['/plan', 'Add a budget'], billForm: ['/plan?tab=bills', 'Edit'], billPay: ['/plan?tab=bills', 'Paid'],
  balance: ['/settings', 'Correct my balance'], pay: ['/settings', 'Change pay schedule'],
  restore: ['/settings', 'Restore a backup'], erase: ['/settings', 'Erase everything'],
}

async function scan(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target + ' ' + n.any[0]?.message).join(' | ')}`)).toEqual([])
}

for (const [theme, hour] of [['light', '09'], ['light', '15'], ['dark', '10']])
  for (const [name, [path, press, day = '2027-01-06']] of Object.entries(SCREENS))
    test(`no accessibility errors: ${name}, ${theme} at ${hour}:00`, async ({ page }) => {
      await open(page, { ...busy(), path, now: `${day}T${hour}:00:00+08:00`, settings: { theme } })
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      if (press) await button(page, press).click()
      await scan(page)
    })

for (const theme of ['light', 'dark'])
  for (const path of ['/', '/calendar', '/goals', '/forest', '/forest/map'])
    test(`no accessibility errors on a computer: ${path}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 })
      await open(page, { ...busy(), path, settings: { theme } })
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
      await scan(page)
    })

for (const theme of ['light', 'dark']) {
  for (const [name, settings] of [['level up', { celebratedLevel: 1 }], ['first look', { forestIntroSeen: false }]])
    test(`no accessibility errors: ${name}, ${theme}`, async ({ page }) => {
      await open(page, { ...busy(), days: [{ id: '2027-01-05', points: 60, quests: null, nothingSpent: false }], settings: { theme, ...settings } })
      await expect(button(page, 'Keep growing')).toBeVisible()
      await scan(page)
    })
  test(`no accessibility errors: onboarding, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('/')
    await expect(button(page, "Let's start")).toBeVisible()
    await scan(page)
    await button(page, "Let's start").click()
    if (info.project.name === 'iphone') {
      await scan(page)
      await button(page, 'Continue without installing').click()
    }
    await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible()
    await scan(page)
  })
}

test('text at 200% does not push the page sideways', async ({ page }) => {
  await open(page, busy())
  for (const path of ['/', '/forest', '/forest/map', '/calendar', '/transactions', '/goals', '/plan', '/plan?tab=bills', '/settings']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect.soft(over, path).toBeLessThanOrEqual(0)
  }
})

test('an expense can be added with the keyboard only', async ({ page }, info) => {
  test.skip(info.project.name === 'iphone', 'Safari skips buttons on Tab unless the owner turns that on')
  await open(page, example())
  const add = button(page, 'Add')
  await expect(add).toBeVisible()
  for (let i = 0; i < 20 && !(await add.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Amount')).toBeFocused()
  await page.keyboard.type('250')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('radio', { name: 'Food' })).toBeChecked()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,250')
  await expect(add).toBeFocused()
})

test('nothing keeps moving with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, example())
  await expect(page.getByTestId('safe-to-spend')).toBeVisible()
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0)
})
