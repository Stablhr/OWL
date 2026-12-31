import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const goal = (id, name, extra = {}) => ({ ...example().goals[0], id, name, createdAt: Number(id.slice(1)), ...extra })
const put = (amount, goalId = 'g1', extra) => tx('goal_in', amount, { goalId, ...extra })
const show = (page, { goals = [goal('g1', 'Laptop')], moves = [], cash = 5000000, ...rest } = {}) =>
  open(page, { ...example(), goals, transactions: [{ ...example().transactions[0], amount: cash }, ...moves], path: '/forest/map', ...rest })
const map = (page) => page.getByRole('region', { name: 'Map', exact: true })
const bubble = (page) => page.getByTestId('speech')
const diggy = (page) => page.getByRole('button', { name: 'Say hi to Diggy' })
const chips = (page) => map(page).getByRole('radio')
const savedOn = (count, goalId) => Array.from({ length: count }, (_, i) => put(10000, goalId, { createdAt: new Date(2026, 11, i + 1, 12).getTime() }))
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('the Forest tab holds the forest and the map', async ({ page }) => {
  await show(page, { path: '/forest' })
  const tabs = page.getByRole('navigation', { name: 'On this page' })
  await expect(tabs.getByRole('link')).toHaveText(['Forest', 'Map'])
  await expect(page.getByRole('heading', { level: 1, name: 'Forest', exact: true })).toBeAttached()
  await tabs.getByRole('link', { name: 'Map' }).click()
  await expect(page).toHaveURL(/\/forest\/map$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Map', exact: true })).toBeAttached()
  await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current=page]')).toHaveText(['Forest'])
})

test('says where a goal stands, and how much there is to the next stop', async ({ page }) => {
  await show(page, { moves: [put(500000)] })
  await expect(map(page)).toContainText('Laptop, 50 percent, 2 of 4 stops reached')
  await expect(bubble(page)).toHaveText('₱2,500 to the next stop.')
  await expect(map(page)).toContainText('₱5,000 of ₱10,000')
  await expect(chips(page)).toHaveCount(0)
})

test('without a target it counts days of saving', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Trip', { target: null })], moves: savedOn(5) })
  await expect(map(page)).toContainText('Trip, 5 days of saving, 1 of 4 stops reached')
  await expect(bubble(page)).toHaveText('2 more days of saving to the next stop.')
  await expect(map(page)).toContainText('₱500 saved')
})

test('one more day is said as one day', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Trip', { target: null })], moves: savedOn(6) })
  await expect(bubble(page)).toHaveText('1 more day of saving to the next stop.')
})

test('a paused goal says so', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Laptop', { status: 'paused' })] })
  await expect(bubble(page)).toHaveText('Paused')
})

test('at the tree, the goal can be opened', async ({ page }) => {
  await show(page, { moves: [put(1200000)] })
  await expect(bubble(page)).toHaveText('We reached your tree!')
  await expect(map(page)).toContainText('4 of 4 stops reached')
  await map(page).getByRole('link', { name: 'Open goal' }).click()
  await expect(page.getByRole('article', { name: 'Laptop' })).toBeInViewport()
})

test('goals are chosen with chips, the most important first', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Trip', { priority: 'low' }), goal('g2', 'Laptop'), goal('g3', 'Phone')], moves: [put(500000, 'g3')] })
  await expect(chips(page)).toHaveCount(3)
  await expect(chips(page).first()).toBeChecked()
  await expect(map(page)).toContainText('Laptop, 0 percent, 0 of 4 stops reached')
  await page.getByRole('radio', { name: 'Phone' }).check()
  await expect(map(page)).toContainText('Phone, 50 percent')
  await expect(map(page)).toContainText('₱5,000 of ₱10,000')
})

test('when the shown goal is finished elsewhere, the map moves to the next', async ({ page, context }) => {
  await show(page, { goals: [goal('g1', 'Laptop'), goal('g2', 'Phone')] })
  await expect(map(page)).toContainText('Laptop, 0 percent')
  const other = await context.newPage()
  await other.goto('/goals')
  await other.getByRole('article', { name: 'Laptop' }).getByRole('button', { name: 'Edit' }).click()
  await other.getByLabel('Status').selectOption('completed')
  await other.getByRole('button', { name: 'Save' }).click()
  await expect(map(page)).toContainText('Phone, 0 percent')
})

test('with no goals, a tree can be planted', async ({ page }) => {
  await show(page, { goals: [] })
  await expect(diggy(page)).toBeVisible()
  await map(page).getByRole('button', { name: 'Plant your first tree' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('money can be added from the bar', async ({ page }) => {
  await show(page, { moves: [put(250000)] })
  await map(page).getByRole('button', { name: 'Add money to Laptop' }).click()
  await page.getByLabel('How much?').fill('2500')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(map(page)).toContainText('Laptop, 50 percent, 2 of 4 stops reached')
})

const apart = (a, b) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024]]) {
  test(`Diggy and his words fit all along the way at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // A goal for each place, so one page shows them all.
    const places = [0, 100000, 250000, 400000, 500000, 750000, 950000, 1000000]
    await show(page, { goals: places.map((_, i) => goal(`g${i + 1}`, `Goal ${i + 1}`)), moves: places.flatMap((n, i) => (n ? [put(n, `g${i + 1}`)] : [])) })
    for (let i = 0; i < places.length; i++) {
      await chips(page).nth(i).check()
      const [him, words, ground] = await Promise.all([diggy(page), bubble(page), map(page)].map((el) => el.boundingBox()))
      for (const box of [him, words]) {
        expect.soft(box.x, `${places[i]}`).toBeGreaterThanOrEqual(ground.x)
        expect.soft(box.x + box.width, `${places[i]}`).toBeLessThanOrEqual(ground.x + ground.width)
      }
      expect.soft(apart(him, words), `${places[i]} apart`).toBe(true)
    }
    expect(await wide(page)).toBeLessThanOrEqual(0)
  })
}

test('at 360 x 640 the map and its bar fit above the menu', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await show(page)
  const bar = await map(page).getByRole('button', { name: 'Add money to Laptop' }).boundingBox()
  const menu = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
  expect(bar.y + bar.height).toBeLessThanOrEqual(menu.y - 20)
})

test('large text stays inside the screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await show(page, { goals: [goal('g1', 'Emergency money for the whole family'), goal('g2', 'Phone')], moves: [put(500000)] })
  await page.addStyleTag({ content: 'html{font-size:200%}' })
  for (const el of [bubble(page), map(page).getByRole('button', { name: /^Add money/ }), page.getByText('₱5,000 of ₱10,000')]) {
    const box = await el.boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(360)
    expect(await el.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1)
  }
  expect(await wide(page)).toBeLessThanOrEqual(0)
})

// Where Diggy's feet are on the drawing, in percent. The path passes 25% of the way at (82.5, 83.4) and 50% at (31.9, 62.7).
const feet = async (page) => {
  const [him, ground] = await Promise.all([diggy(page).boundingBox(), page.getByTestId('map').boundingBox()])
  return { x: ((him.x + him.width / 2 - ground.x) / ground.width) * 100, y: ((him.y + him.height * 0.97 - ground.y) / ground.height) * 100 }
}
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 3
const QUARTER = { x: 82.5, y: 83.4 }
const HALF = { x: 31.9, y: 62.7 }
async function add2500(page) {
  await map(page).getByRole('button', { name: 'Add money to Laptop' }).click()
  await page.getByLabel('How much?').fill('2500')
  await page.evaluate(() => {
    // Notes every place Diggy is seen at, from now on.
    window.seen = []
    const look = () => {
      const him = document.querySelector('[aria-label="Say hi to Diggy"]').getBoundingClientRect()
      const ground = document.querySelector('[data-testid=map]').getBoundingClientRect()
      window.seen.push({ x: ((him.x + him.width / 2 - ground.x) / ground.width) * 100, y: ((him.y + him.height * 0.97 - ground.y) / ground.height) * 100 })
      requestAnimationFrame(look)
    }
    look()
  })
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(map(page)).toContainText('2 of 4 stops reached')
  await expect.poll(async () => near(await feet(page), HALF)).toBe(true)
  return page.evaluate((path) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    line.setAttribute('d', path)
    const points = Array.from({ length: 201 }, (_, i) => line.getPointAtLength((i / 200) * line.getTotalLength())).map(({ x, y }) => ({ x: x / 3.6, y: y / 4.4 }))
    return window.seen.map((at) => ({ ...at, off: Math.min(...points.map((p) => Math.hypot(p.x - at.x, p.y - at.y))) }))
  }, await page.locator('[data-testid=map] path[stroke-width="24"]').getAttribute('d'))
}
const between = (seen) => seen.filter((at) => !near(at, QUARTER) && !near(at, HALF))

test('Diggy walks along the path to his new place', async ({ page }) => {
  await show(page, { moves: [put(250000)] })
  expect(near(await feet(page), QUARTER)).toBe(true)
  const seen = await add2500(page)
  expect(between(seen).length).toBeGreaterThan(5)
  expect(Math.max(...seen.map(({ off }) => off))).toBeLessThan(3)
  await expect(bubble(page)).toHaveText('₱2,500 to the next stop.')
})

for (const [name, still] of [['reduced motion', false], ['Diggy Still', true]]) {
  test(`with ${name} he is there at once`, async ({ page }) => {
    if (!still) await page.emulateMedia({ reducedMotion: 'reduce' })
    await show(page, { moves: [put(250000)], settings: { diggyMoves: !still } })
    expect(between(await add2500(page))).toEqual([])
  })
}

test('choosing another goal places him there at once', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Laptop'), goal('g2', 'Phone')], moves: [put(250000), put(500000, 'g2')] })
  await page.getByRole('radio', { name: 'Phone' }).check()
  expect(near(await feet(page), HALF)).toBe(true)
})

test('after money is moved back he stands further back, and the stop stays gold', async ({ page }) => {
  await show(page, { moves: [put(300000, 'g1', { createdAt: 1 }), tx('goal_out', 200000, { goalId: 'g1', createdAt: 2 })] })
  await expect(map(page)).toContainText('Laptop, 10 percent, 1 of 4 stops reached')
  await expect(page.locator('[data-stop="1"]')).toHaveAttribute('data-reached', 'true')
  expect((await feet(page)).x).toBeLessThan(60)
})

test('choosing another goal during a walk places him on that one', async ({ page }) => {
  await show(page, { goals: [goal('g1', 'Laptop'), goal('g2', 'Phone')], moves: [put(250000), put(250000, 'g2')] })
  await map(page).getByRole('button', { name: 'Add money to Laptop' }).click()
  await page.getByLabel('How much?').fill('7500')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(bubble(page)).toHaveCount(0) // he is walking
  await page.getByRole('radio', { name: 'Phone' }).check()
  await expect(bubble(page)).toBeVisible()
  await page.waitForTimeout(1500)
  expect(near(await feet(page), QUARTER)).toBe(true)
})

for (const [width, height] of [[1024, 768], [1440, 900]]) {
  test(`on a computer the map is wide and Diggy fits at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const places = [0, 100000, 250000, 400000, 500000, 600000, 750000, 900000, 1000000]
    await show(page, { goals: places.map((_, i) => goal(`g${i + 1}`, `Goal ${i + 1}`)), moves: places.flatMap((n, i) => (n ? [put(n, `g${i + 1}`)] : [])) })
    const drawing = page.getByTestId('map')
    await expect(drawing).toBeVisible()
    const [ground, all] = [await drawing.boundingBox(), await map(page).boundingBox()]
    expect(ground.width / ground.height).toBeCloseTo(1000 / 420, 1)
    expect(ground.width).toBeCloseTo(all.width - 24, 0)
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
    for (let i = 0; i < places.length; i++) {
      await chips(page).nth(i).check()
      const [him, words] = await Promise.all([diggy(page).boundingBox(), bubble(page).boundingBox()])
      for (const box of [him, words]) {
        expect.soft(box.x, `${places[i]}`).toBeGreaterThanOrEqual(all.x)
        expect.soft(box.x + box.width, `${places[i]}`).toBeLessThanOrEqual(all.x + all.width)
      }
      expect.soft(apart(him, words), `${places[i]} apart`).toBe(true)
    }
  })
}

for (const [width, height] of [[360, 640], [390, 844], [1024, 768]]) {
  test(`the message after adding money leaves the total and Add in view at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await show(page, { moves: [put(250000)] })
    await map(page).getByRole('button', { name: 'Add money to Laptop' }).click()
    await page.getByLabel('How much?').fill('2500')
    await page.getByRole('button', { name: 'Save' }).click()
    const message = page.getByText('Nice work.')
    await expect(message).toBeVisible()
    await page.waitForTimeout(600) // it has slid into place
    const card = await message.evaluate((el) => { while (getComputedStyle(el).position !== 'fixed') el = el.parentElement; return (({ x, y, width, height }) => ({ x, y, width, height }))((el.firstElementChild ?? el).getBoundingClientRect()) })
    for (const part of [map(page).getByText('₱5,000 of ₱10,000'), map(page).getByRole('button', { name: /^Add money/ })]) {
      expect(apart(card, await part.boundingBox())).toBe(true)
    }
  })
}
