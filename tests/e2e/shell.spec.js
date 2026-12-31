import { test, expect } from '@playwright/test'
import { open, tx } from './helpers.js'

const menu = (page) => page.getByRole('navigation', { name: 'Main' })
const tabs = (page) => page.getByRole('navigation', { name: 'On this page' })
const title = (page, name) => expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeAttached()

test('phone has a bottom bar that reaches every page', async ({ page }) => {
  await open(page)
  await expect(menu(page).getByRole('link')).toHaveText(['Home', 'Money', 'Forest', 'Plan'])
  await expect(menu(page).getByRole('button', { name: 'Add' })).toBeVisible()
  const box = await menu(page).boundingBox()
  expect(box.y + box.height).toBeCloseTo(page.viewportSize().height, 0)
  for (const [link, name] of [['Money', 'Calendar'], ['Forest', 'Forest'], ['Plan', 'Goals'], ['Home', 'Good morning, Ana']]) {
    await menu(page).getByRole('link', { name: link }).click()
    await title(page, name)
  }
  await page.getByRole('link', { name: 'Settings' }).click()
  await title(page, 'Settings')
})

test('Money has Calendar and List; Plan has Goals, Budget and Bills', async ({ page }) => {
  await open(page, { path: '/calendar' })
  for (const [path, names] of [['/calendar', ['Calendar', 'List']], ['/forest', ['Forest', 'Map']], ['/goals', ['Goals', 'Budget', 'Bills']]]) {
    await page.goto(path)
    await expect(tabs(page).getByRole('link')).toHaveText(names)
    for (const name of names) {
      await tabs(page).getByRole('link', { name }).click()
      await title(page, name)
      await expect(tabs(page).locator('[aria-current=page]')).toHaveText([name])
    }
  }
})

test('the menu shows which part of the app is open', async ({ page }) => {
  await open(page)
  for (const [path, name] of [['/', 'Home'], ['/calendar', 'Money'], ['/transactions?category=food', 'Money'], ['/forest', 'Forest'], ['/forest/map', 'Forest'], ['/goals', 'Plan'], ['/plan?tab=bills', 'Plan']]) {
    await page.goto(path)
    await expect(menu(page).locator('[aria-current=page]'), path).toHaveText([name])
  }
})

test('old addresses keep their filters', async ({ page }) => {
  await open(page, { path: '/transactions?category=food&type=expense', transactions: [tx('expense', 100, { category: 'food' }), tx('expense', 200, { category: 'transport' })] })
  await expect(page.getByText('1 found')).toBeVisible()
  await expect(page.getByLabel('Category')).toHaveValue('food')
})

test('desktop has a left sidebar, with Settings in it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  const box = await menu(page).boundingBox()
  expect(box.x).toBe(0)
  expect(box.width).toBeLessThan(300)
  await expect(page.getByRole('link', { name: 'Settings' })).toHaveCount(1)
  await menu(page).getByRole('link', { name: 'Settings' }).click()
  await title(page, 'Settings')
})

for (const [width, size] of [[320, 100], [360, 200]]) {
  test(`nothing at the top or in the menu is covered or cut off at ${width} px with text at ${size}%`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await open(page)
    for (const path of ['/calendar', '/goals', '/plan', '/forest', '/settings']) {
      await page.goto(path)
      await page.addStyleTag({ content: `html { font-size: ${size}% }` })
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
      const problems = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect()
        const gear = document.querySelector('main a[href="/settings"]')
        const top = [...document.querySelectorAll('main header :is(a, h1:not(.sr-only)), main .forest h1:not(.sr-only)')]
        const bar = [...document.querySelectorAll('nav[aria-label=Main] :is(a, button)')].filter((el) => box(el).width)
        const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        return [
          ...top.filter((el) => box(gear).width && meets(box(gear), box(el))).map((el) => `gear covers ${el.textContent}`),
          ...[...top, ...bar].filter((el) => box(el).left < 0 || box(el).right > innerWidth || el.scrollWidth > el.clientWidth + 1).map((el) => `${el.textContent} is cut off`),
        ]
      })
      expect(problems, path).toEqual([])
    }
  })
}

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

test('a page opens at its top, and going back returns to where one was', async ({ page }) => {
  await open(page, { path: '/transactions', transactions: Array.from({ length: 60 }, () => tx('expense', 100, { category: 'food' })) })
  await expect(page.getByRole('listitem')).toHaveCount(60)
  await page.evaluate(() => scrollTo(0, 1500))
  await menu(page).getByRole('link', { name: 'Home' }).click()
  await title(page, 'Good morning, Ana')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await page.goBack()
  await title(page, 'List')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000)
})
