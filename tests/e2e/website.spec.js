import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const size = (page, width, height = 900) => page.setViewportSize({ width, height })
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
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

const forest = (page) => page.getByRole('region', { name: 'Your forest' })
const safe = (page) => page.getByRole('region', { name: 'Safe to spend' })
const thisMonth = (page) => page.getByRole('region', { name: 'This month' })
const quests = (page) => page.getByRole('region', { name: /quests/i })
const overview = (page) => page.getByRole('region', { name: 'Overview' })
const recent = (page) => page.getByRole('region', { name: 'Recent' })
const loaded = (page) => expect(overview(page)).toBeVisible()

for (const width of [1024, 1440]) {
  test(`Home has three rows of two at ${width} px`, async ({ page }) => {
    await size(page, width)
    await open(page, example())
    await loaded(page)
    for (const [left, right] of [[forest, safe], [thisMonth, quests], [overview, recent]]) {
      const [a, b] = [await box(left(page)), await box(right(page))]
      expect(b.y).toBeCloseTo(a.y, 0)
      expect(b.x).toBeGreaterThan(a.x + a.width)
    }
    expect((await box(safe(page))).height).toBeCloseTo((await box(forest(page))).height, 0)
  })
}

test('the calendar on Home shows this month and opens a day', async ({ page }) => {
  await size(page, 1440)
  await open(page, { ...example(), transactions: [...example().transactions, tx('expense', 25000, { checkId: 'c1', category: 'food', date: '2027-01-04' })] })
  await expect(thisMonth(page).getByRole('heading', { name: 'January 2027' })).toBeVisible()
  await expect(thisMonth(page).getByRole('button', { pressed: true })).toHaveCount(0)
  await thisMonth(page).getByRole('button', { name: 'January 4, spent ₱250' }).click()
  await expect(page).toHaveURL(/\/calendar\?day=2027-01-04$/)
  await expect(page.getByRole('region', { name: 'Chosen day' }).getByRole('heading', { name: /January 4$/ })).toBeVisible()
})

test('arrow keys move through the calendar on Home, and Enter opens the day', async ({ page }) => {
  await size(page, 1440)
  await open(page, example())
  await thisMonth(page).locator('[tabindex="0"]').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(thisMonth(page).locator('[data-day="2027-01-05"]')).toBeFocused()
  await expect(page).toHaveURL(/\/$/)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/calendar\?day=2027-01-05$/)
})

test('below a computer’s width Home has no calendar, and keeps its order', async ({ page }) => {
  await size(page, 1023)
  await open(page, example())
  await loaded(page)
  await expect(page.getByRole('grid')).toHaveCount(0)
  const tops = await Promise.all([forest, safe, quests, overview, recent].map(async (part) => (await box(part(page))).y))
  expect(tops).toEqual(tops.toSorted((a, b) => a - b))
  expect((await box(safe(page))).y).toBeLessThan((await box(forest(page))).y + (await box(forest(page))).height)
})

for (const [width, count, trees, sign] of [[360, 5, 2, 'and 3 more'], [1024, 5, 2, 'and 3 more'], [1280, 5, 3, 'and 2 more'], [1024, 3, 2, 'and 1 more'], [1280, 3, 3, null]]) {
  test(`Home draws ${trees} of ${count} trees at ${width} px`, async ({ page }) => {
    await size(page, width)
    await open(page, { ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Bike', 'Camera').slice(0, count) })
    const drawn = forest(page).getByRole('link', { name: / tree, / }).filter({ visible: true })
    await expect(drawn).toHaveCount(trees)
    const ground = await box(forest(page))
    for (const tree of await drawn.all()) {
      const at = await box(tree)
      expect(at.x).toBeGreaterThanOrEqual(ground.x)
      expect(at.x + at.width).toBeLessThanOrEqual(ground.x + ground.width)
    }
    const more = forest(page).getByRole('link', { name: / more$/ })
    if (sign) await expect(more).toHaveAccessibleName(sign)
    else await expect(more).toHaveCount(0)
  })
}

test('a large amount fits its card at 1024 px', async ({ page }) => {
  await size(page, 1024)
  await open(page, { ...example(), transactions: [{ ...example().transactions[0], amount: 9999999900 }] })
  const amount = page.getByTestId('safe-to-spend')
  await expect(amount).toBeVisible()
  expect(await amount.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
})

test('with nothing recorded, the last row has no empty side', async ({ page }) => {
  await size(page, 1440)
  await open(page)
  await loaded(page)
  await expect(recent(page)).toHaveCount(0)
  const [low, top] = [await box(overview(page)), await box(forest(page))]
  const right = await box(safe(page))
  expect(low.x + low.width).toBeCloseTo(right.x + right.width, 0)
  expect(low.x).toBeCloseTo(top.x, 0)
})

test('the payday form keeps its amount when the window changes size', async ({ page }) => {
  await size(page, 1440)
  await open(page, { ...example(), settings: { paySchedules: [{ kind: 'monthly', anchor: '2027-01-05', days: [5], until: null }] } })
  await page.getByLabel('Amount received').fill('4321')
  for (const width of [900, 1440]) {
    await size(page, width)
    await expect(page.getByLabel('Amount received')).toHaveValue(/4,?321/)
  }
})

test('the forest stays in view beside its lists on a computer', async ({ page }) => {
  await size(page, 1440, 600)
  await open(page, { ...example(), path: '/forest' })
  const level = page.getByRole('region', { name: 'Your level' })
  await expect(level).toBeVisible()
  const [scene, side] = [await box(forest(page)), await box(level)]
  expect(side.x).toBeGreaterThan(scene.x + scene.width)
  expect(side.y).toBeCloseTo(scene.y, 0)
  expect(scene.width / side.width).toBeCloseTo(1.5, 1)
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(50)
  expect((await box(forest(page))).y).toBeCloseTo(scene.y, 0)
})

test('the calendar on Home keeps its width while the day loads', async ({ page }) => {
  await size(page, 1440)
  await page.addInitScript(() => {
    window.widths = new Set()
    const look = () => {
      const month = document.querySelector('[aria-label="This month"]')
      if (month) window.widths.add(Math.round(month.getBoundingClientRect().width))
    }
    new MutationObserver(look).observe(document, { childList: true, subtree: true, attributes: true })
  })
  await open(page, example())
  await expect(quests(page)).toBeVisible()
  expect(await page.evaluate(() => [...window.widths])).toHaveLength(1)
})
