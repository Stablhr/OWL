import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const goal = (id, name, extra = {}) => ({ ...example().goals[0], id, name, createdAt: Number(id.slice(1)), ...extra })
const region = (page, name) => page.getByRole('region', { name, exact: true })
const show = (page, data) => open(page, { ...example(), ...data, path: '/forest' })

const rich = () => {
  const { transactions, bills } = example()
  bills.push({ ...bills[0], id: 'b2', name: 'Water', schedules: [{ kind: 'monthly', anchor: '2027-01-05', days: [5], until: null }] })
  transactions.push(
    tx('goal_in', 800000, { goalId: 'g2' }), tx('goal_in', 1000000, { goalId: 'g3' }), tx('goal_in', 5000, { goalId: 'g4' }),
    tx('expense', 100, { checkId: 'c1', billId: 'b2', billDueDate: '2027-01-05' }),
  )
  return { transactions, bills, goals: [goal('g1', 'Laptop'), goal('g2', 'Trip'), goal('g3', 'Phone', { status: 'completed', completedAt: 5 }), goal('g4', 'Rainy days', { target: null, status: 'paused' })] }
}

test('the level plate on Home opens Forest', async ({ page }) => {
  await open(page, example())
  await page.getByRole('link', { name: /^Level 1, New Sprout/ }).click()
  await expect(page).toHaveURL('/forest')
  await expect(page.getByRole('heading', { level: 1, name: 'Forest', exact: true })).toBeAttached()
})

test('shows the level, the points to the next one and what it adds', async ({ page }) => {
  await show(page, { days: [{ id: '2027-01-05', points: 50, quests: null, nothingSpent: false }] })
  await expect(page.getByText('Level 2, 100 points to level 3')).toBeVisible()
  await expect(page.getByText('Level 3 adds mushrooms.')).toBeVisible()
})
test('from level 9 on, no level promises something new', async ({ page }) => {
  await show(page, { days: Array.from({ length: 40 }, (_, i) => ({ id: `2026-11-${i + 10}`, points: 50, quests: null, nothingSpent: false })) })
  await expect(page.getByText('Level 9, 250 points to level 10')).toBeVisible()
  await expect(page.getByText(/ adds /)).toHaveCount(0)
})

test('counts trees, fruits and lit lanterns', async ({ page }) => {
  await show(page, rich())
  await expect(region(page, 'So far').getByRole('listitem')).toHaveText(['4trees', '8fruits', '1lit lantern'])
})

test('lists every growing tree, and each opens its goal', async ({ page }) => {
  await show(page, { goals: ['Laptop', 'Trip', 'Phone', 'Bike', 'Camera', 'Pets'].map((name, i) => goal(`g${i + 1}`, name)) })
  const growing = region(page, 'Growing now').getByRole('link')
  await expect(growing).toHaveText(['Laptop30%', 'Trip0%', 'Phone0%', 'Bike0%', 'Camera0%', 'Pets0%'])
  await growing.filter({ hasText: 'Pets' }).click()
  await expect(page.getByRole('article', { name: 'Pets' })).toBeInViewport({ ratio: 0.9 })
})

for (const [width, count] of [[360, 2], [768, 2], [900, 4], [1024, 2], [1280, 4]]) {
  test(`draws ${count} trees beside Diggy at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await show(page, { goals: ['Laptop', 'Trip', 'Phone', 'Bike', 'Camera'].map((name, i) => goal(`g${i + 1}`, name)) })
    const trees = region(page, 'Your forest').getByRole('link', { name: / tree, / }).filter({ visible: true })
    await expect(trees).toHaveCount(count)
    const scene = await region(page, 'Your forest').boundingBox()
    for (const tree of await trees.all()) {
      const box = await tree.boundingBox()
      expect(box.x).toBeGreaterThanOrEqual(scene.x)
      expect(box.x + box.width).toBeLessThanOrEqual(scene.x + scene.width)
    }
  })
}

test('a goal without a target shows what was saved, and finished goals have their own list', async ({ page }) => {
  await show(page, rich())
  await expect(region(page, 'Growing now').getByRole('link', { name: /Rainy days/ })).toHaveText('Rainy days₱50')
  await expect(region(page, 'Finished').getByRole('listitem')).toHaveText(['Phone'])
})
test('nothing says Finished before a goal is', async ({ page }) => {
  await show(page, {})
  await expect(region(page, 'Growing now')).toBeVisible()
  await expect(region(page, 'Finished')).toHaveCount(0)
})

test('with no goals, a tree can be planted here', async ({ page }) => {
  await show(page, { goals: [], transactions: [] })
  await page.getByRole('button', { name: 'Plant your first tree' }).click()
  await expect(page.getByRole('dialog', { name: 'New goal' })).toBeVisible()
})

test('the points table has every way to earn, and the limit', async ({ page }) => {
  await show(page, {})
  const table = page.getByRole('table', { name: 'How to earn points' })
  await expect(table.getByRole('row')).toHaveCount(7)
  await expect(table.getByRole('row', { name: 'Add money to a goal 20' })).toBeVisible()
  await expect(page.getByText('Each counts once a day, up to 50 points a day.')).toBeVisible()
})

test('lanterns say which bills are paid', async ({ page }) => {
  const data = example()
  data.bills.push({ ...data.bills[0], id: 'b2', name: 'Water', schedules: [{ kind: 'monthly', anchor: '2027-01-05', days: [5], until: null }] })
  data.transactions.push(tx('expense', 100, { checkId: 'c1', billId: 'b2', billDueDate: '2027-01-05' }))
  await show(page, data)
  const lanterns = page.getByRole('list', { name: 'Bills this month' }).getByRole('listitem')
  await expect(lanterns).toHaveText(['Internet, due Jan 10, not paid yet', 'Water, due Jan 5, paid'])
})

