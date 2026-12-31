import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const size = (page, width, height = 900) => page.setViewportSize({ width, height })
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
const box = (locator) => locator.boundingBox()
const goals = (...names) => names.map((name, i) => ({ ...example().goals[0], id: `g${i + 1}`, name, createdAt: i + 1 }))
const stamp = { createdAt: 1, updatedAt: 1 }
const four = () => ({
  ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Bike'),
  budgets: ['overall', 'food', 'transport', 'bills'].map((id) => ({ id, limit: 500000, ...stamp })),
  bills: ['Internet', 'Rent', 'Water', 'Gym'].map((name, i) => ({ ...example().bills[0], id: `b${i}`, name, schedules: [{ kind: 'monthly', anchor: `2027-01-1${i}`, days: [10 + i], until: null }] })),
})

for (const [path, add] of [['/goals', 'New goal'], ['/plan', 'Add a budget'], ['/plan?tab=bills', 'Add a bill']]) {
  test(`${path} has two columns on a computer and one below it`, async ({ page }) => {
    await size(page, 1440)
    await open(page, { ...four(), path })
    const cards = page.getByRole('main').getByRole('article')
    await expect(cards).toHaveCount(4)
    const [a, b, c, d] = await Promise.all([0, 1, 2, 3].map((i) => box(cards.nth(i))))
    expect(a.y).toBeCloseTo(b.y, 0)
    expect(c.y).toBeCloseTo(d.y, 0)
    expect(b.x).toBeGreaterThan(a.x + a.width)
    expect(c.y).toBeGreaterThan(a.y + a.height)
    const button = await box(page.getByRole('button', { name: add }))
    expect(button.x + button.width).toBeCloseTo(b.x + b.width, 0)

    await size(page, 1023)
    const [one, two] = [await box(cards.nth(0)), await box(cards.nth(1))]
    expect(two.y).toBeGreaterThan(one.y + one.height - 1)
    expect(two.x).toBeCloseTo(one.x, 0)
  })
}

test('content is at most 1,280 px wide', async ({ page }) => {
  await size(page, 1920)
  await open(page, { ...four(), path: '/goals' })
  const main = page.getByRole('main')
  await expect(main.getByRole('article')).toHaveCount(4) // loaded
  const inner = await main.evaluate((el) => el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) * 2)
  expect(inner).toBe(1280)
})

for (const path of ['/transactions', '/settings']) {
  test(`${path} keeps a comfortable reading width`, async ({ page }) => {
    await size(page, 1440)
    await open(page, { ...example(), path })
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
    const sizes = await page.getByRole('main').evaluate((el) => [...el.querySelectorAll('header, input, li, section')].map((e) => e.getBoundingClientRect().width))
    expect(Math.max(...sizes)).toBeLessThanOrEqual(672)
    expect(Math.max(...sizes)).toBeGreaterThan(560)
  })
}

test('Tab follows the goals in the order seen', async ({ page }) => {
  await size(page, 1440)
  await open(page, { ...four(), path: '/goals' })
  await page.getByRole('button', { name: 'New goal' }).focus()
  const seen = []
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab')
    seen.push(await page.evaluate(() => document.activeElement.closest('article')?.ariaLabel))
  }
  expect([...new Set(seen)].slice(0, 3)).toEqual(['Laptop', 'Trip', 'Phone'])
})

test('a form keeps its text when the window changes size', async ({ page }) => {
  await size(page, 1440)
  await open(page, { ...four(), path: '/goals' })
  await page.getByRole('button', { name: 'New goal' }).click()
  await page.getByLabel('What is it for?').fill('Camera')
  for (const width of [800, 1440]) {
    await size(page, width)
    await expect(page.getByLabel('What is it for?')).toHaveValue('Camera')
  }
})

const PAGES = ['/', '/calendar', '/transactions', '/forest', '/forest/map', '/goals', '/plan', '/plan?tab=bills', '/settings']
for (const [width, text] of [[1024, 100], [1280, 100], [1440, 100], [1024, 200]]) {
  test(`nothing scrolls sideways at ${width} px with ${text}% text`, async ({ page }) => {
    await size(page, width)
    await open(page, four())
    for (const path of PAGES) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
      if (text !== 100) await page.addStyleTag({ content: `html{font-size:${text}%}` })
      expect.soft(await sideways(page), path).toBeLessThanOrEqual(0)
    }
  })
}

test('the chosen day stands beside the month on a computer, and below it on less', async ({ page }) => {
  await size(page, 1440)
  await open(page, { ...example(), path: '/calendar' })
  const day = page.getByRole('region', { name: 'Chosen day' })
  const month = page.getByRole('grid')
  const top = page.getByRole('button', { name: 'Previous month' })
  await expect(day).toBeVisible()
  expect((await box(day)).x).toBeGreaterThan((await box(month)).x + (await box(month)).width - 8)
  expect((await box(day)).y).toBeCloseTo((await box(top)).y, 0)
  await month.locator('[tabindex="0"]').focus()
  await page.keyboard.press('Tab')
  expect(await day.evaluate((el) => el.contains(document.activeElement))).toBe(true)

  await size(page, 1023)
  expect((await box(day)).y).toBeGreaterThan((await box(month)).y + (await box(month)).height - 1)
})
