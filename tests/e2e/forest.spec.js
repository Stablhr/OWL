import { test, expect } from '@playwright/test'
import { example, NOW, open, settings, tx } from './helpers.js'

test('data saved by the version before the forest opens unchanged', async ({ page }) => {
  await page.clock.install({ time: new Date(NOW) })
  await page.route('**/blank', (route) => route.fulfill({ contentType: 'text/html', body: '<p>blank</p>' }))
  await page.goto('/blank')
  const { forestIntroSeen, ...old } = settings
  await page.evaluate(async (tables) => {
    const request = indexedDB.open('owl', 10) // Dexie saves its version 1 as 10
    request.onupgradeneeded = () => {
      const store = (name, indexes = []) => {
        const made = request.result.createObjectStore(name, { keyPath: 'id' })
        for (const index of indexes) made.createIndex(index, index)
        for (const row of tables[name] ?? []) made.put(row)
      }
      store('transactions', ['date', 'type', 'checkId', 'goalId', 'billId', 'pairId'])
      for (const name of ['goals', 'bills', 'budgets', 'paydays', 'settings']) store(name)
    }
    await new Promise((resolve, reject) => {
      request.onsuccess = resolve
      request.onerror = () => reject(request.error)
    })
    request.result.close()
  }, { ...example(), settings: [old] })

  await page.goto('/')
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')
  await page.goto('/goals')
  await expect(page.getByRole('article', { name: 'Laptop' })).toContainText('₱3,000 of ₱10,000')
  const stores = () => page.evaluate(() => new Promise((resolve) => {
    const request = indexedDB.open('owl')
    request.onsuccess = () => {
      const all = request.result.transaction('days').objectStore('days').getAll()
      all.onsuccess = () => resolve([[...request.result.objectStoreNames], all.result.map((d) => d.quests?.length)])
    }
  }))
  await expect.poll(stores).toEqual([['bills', 'budgets', 'days', 'goals', 'paydays', 'settings', 'transactions'], [3]])
})

const forest = (page) => page.getByRole('region', { name: 'Your forest' })
const diggy = (page) => forest(page).getByRole('button', { name: 'Say hi to Diggy' })
const goals = (...names) => names.map((name, i) => ({ ...example().goals[0], id: `g${i + 1}`, name, createdAt: i + 1 }))
const overlap = async (a, b) => {
  const [one, two] = [await a.boundingBox(), await b.boundingBox()]
  return one.x < two.x + two.width && two.x < one.x + one.width && one.y < two.y + two.height && two.y < one.y + one.height
}

test('each goal is a tree that opens that goal', async ({ page }) => {
  await open(page, { ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Camera') })
  await page.getByRole('link', { name: 'Laptop tree, 30 percent, ₱3,000 of ₱10,000' }).click()
  await expect(page.getByRole('heading', { name: 'Goals' })).toBeAttached()
  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('link', { name: /^Trip tree/ }).click()
  await expect(page.getByRole('article', { name: 'Trip' })).toBeInViewport({ ratio: 0.9 })
})

test('with no goals, the soil opens the new goal form', async ({ page }) => {
  await open(page, { ...example(), goals: [], transactions: [] })
  await page.getByRole('button', { name: 'Plant your first tree' }).click()
  await page.getByLabel('What is it for?').fill('Bike')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('link', { name: /^Bike tree/ })).toBeVisible()
})

test('five goals show two trees and "and 3 more", which opens Forest', async ({ page }) => {
  await open(page, { ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Camera', 'Bike') })
  await expect(forest(page).getByRole('link', { name: / tree, / })).toHaveCount(2)
  await expect(forest(page).getByRole('link', { name: 'and 3 more' })).toHaveAttribute('href', '/forest')
})

test('one goal stands on the left, and Diggy fills the middle', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await open(page, example())
  const owl = await diggy(page).boundingBox()
  const tree = await forest(page).getByRole('link', { name: /^Laptop tree/ }).boundingBox()
  expect(owl.width).toBeGreaterThanOrEqual(160)
  expect(owl.width).toBeLessThanOrEqual(180)
  expect(Math.abs(owl.x + owl.width / 2 - 180)).toBeLessThanOrEqual(1)
  expect(tree.x + tree.width).toBeLessThanOrEqual(owl.x)
})

test('tapping Diggy moves to his next line and announces it', async ({ page }) => {
  await open(page, { ...example(), now: '2027-01-09T10:00:00+08:00' })
  const spoken = forest(page).getByRole('status')
  await expect(forest(page).getByText('Internet is due tomorrow. ₱4,500.')).toBeVisible()
  await expect(spoken).toBeEmpty()
  await diggy(page).click()
  await expect(spoken).toHaveText('6 days to payday. About ₱750 a day.')
  await diggy(page).click()
  await expect(spoken).toHaveText('Internet is due tomorrow. ₱4,500.')
})

test('safe to spend leaves 72 px above the bottom bar on a 360 by 640 screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await open(page, example())
  const amount = await page.getByTestId('safe-to-spend').boundingBox()
  const bar = await page.getByRole('navigation', { name: 'Main' }).boundingBox()
  expect(amount.y + amount.height).toBeLessThanOrEqual(bar.y - 72)
})

const highLevel = Array.from({ length: 40 }, (_, i) => ({ id: `2026-11-${i + 10}`, points: 50, quests: null, nothingSpent: false }))

for (const width of [320, 360, 412, 768, 1024, 1280, 1440]) {
  test(`nothing overlaps Diggy or his words at ${width} px, even with long names`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page, { ...example(), goals: goals('Emergency money for the whole family 27', 'Emergency money for all of our pets 2027', 'Trip', 'Bike'), days: highLevel, settings: { nickname: 'Maria Christina Angelica' } })
    await expect(diggy(page)).toBeVisible()
    const others = [...(await forest(page).getByRole('link').filter({ visible: true }).all()), forest(page).getByRole('heading')]
    expect(others).toHaveLength(width < 1280 ? 5 : 6)
    const bubble = forest(page).getByTestId('speech')
    for (const other of others) {
      expect.soft(await overlap(diggy(page), other)).toBe(false)
      expect.soft(await overlap(bubble, other)).toBe(false)
    }
    expect(await overlap(diggy(page), bubble)).toBe(false)
    expect(await overlap(page.getByRole('link', { name: 'Settings' }), forest(page).getByRole('heading'))).toBe(false)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  })
}

for (const width of [360, 412, 768]) {
  test(`what levels add keeps clear of Diggy, his words and the signs at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page, { ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Bike'), days: highLevel })
    await expect(diggy(page)).toBeVisible()
    await expect(forest(page).locator('[data-level]')).toHaveCount(8)
    const touching = await page.evaluate(() => {
      const scene = document.querySelector('.forest')
      const things = [scene.querySelector('button'), scene.querySelector('[data-testid=speech]'), ...scene.querySelectorAll('a[href*=goal-] span, a[href="/forest"]')]
      const shapes = [...scene.querySelectorAll('[data-level] :is(path, ellipse, circle, rect)')]
      return shapes.flatMap((shape) => {
        const a = shape.getBoundingClientRect()
        return things.filter((thing) => {
          const b = thing.getBoundingClientRect()
          return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        }).map((thing) => `level ${shape.closest('[data-level]').dataset.level} and ${thing.textContent || 'Diggy'}`)
      })
    })
    expect([...new Set(touching)]).toEqual([])
  })
}

test('text at 200% keeps the level and the goal signs clear of everything else', async ({ page }) => {
  await open(page, { ...example(), goals: goals('Laptop', 'Trip', 'Phone', 'Camera') })
  await expect(diggy(page)).toBeVisible()
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  expect(await overlap(page.getByRole('link', { name: 'Settings' }), forest(page).getByText('New Sprout'))).toBe(false)
  const more = await forest(page).getByRole('link', { name: 'and 2 more' }).boundingBox()
  expect(more.x + more.width).toBeLessThanOrEqual(page.viewportSize().width)
  expect(await overlap(diggy(page), forest(page).getByTestId('speech'))).toBe(false)
})

const swaying = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.target.closest('.forest')).length)

test('nothing in the forest moves with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, example())
  await expect(forest(page)).toBeVisible()
  await page.waitForTimeout(400)
  expect(await swaying(page)).toBe(0)
})
test('nothing in the forest moves when Diggy is Still', async ({ page }) => {
  await open(page, { ...example(), settings: { diggyMoves: false } })
  await expect(forest(page)).toBeVisible()
  await page.waitForTimeout(400)
  expect(await swaying(page)).toBe(0)
})

test('movement stops when the forest is scrolled off screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 400 })
  await open(page, { ...example(), days: [{ id: '2027-01-05', points: 50, quests: null, nothingSpent: false }] })
  await expect(forest(page)).toBeVisible()
  await expect.poll(() => swaying(page)).toBeGreaterThan(1)
  await page.waitForTimeout(1500) // his opening wave
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await expect.poll(() => swaying(page)).toBe(0)
  await page.evaluate(() => scrollTo(0, 0))
  await expect.poll(() => swaying(page)).toBeGreaterThan(1)
})

test('each goal card shows its tree, and adding money there grows it without leaving the page', async ({ page }) => {
  await open(page, { ...example(), path: '/goals' })
  const tree = page.getByRole('article', { name: 'Laptop' }).locator('[data-stage]')
  await expect(tree).toHaveAttribute('data-stage', '2')
  await page.getByRole('button', { name: 'Add money' }).click()
  await page.getByLabel('How much?').fill('2000')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(tree).toHaveAttribute('data-stage', '3')
})
