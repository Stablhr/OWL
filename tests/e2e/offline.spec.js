import { test, expect } from '@playwright/test'
import { example, open } from './helpers.js'

test('works offline after the first visit, and nothing leaves the app', async ({ page, context, baseURL }, info) => {
  test.skip(info.project.name === 'iphone', 'Service workers are only testable in Chromium here')
  const outside = []
  context.on('request', (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(baseURL) && outside.push(r.url()))
  await open(page, example())
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText('Offline, still saving on this device')).toBeVisible()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')

  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await page.getByLabel('Amount').fill('250')
  await page.getByRole('radio', { name: 'Food' }).check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,250')

  for (const [path, title] of [['/calendar', 'Calendar'], ['/transactions', 'List'], ['/forest', 'Forest'], ['/forest/map', 'Map'], ['/goals', 'Goals'], ['/plan', 'Budget'], ['/settings', 'Settings']]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeAttached()
  }
  await page.goto('/')
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,250')
  const fonts = await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].filter((f) => f.status === 'loaded').length))
  expect(fonts).toBeGreaterThan(0)
  await context.setOffline(false)
  await expect(page.getByText('Offline, still saving on this device')).toHaveCount(0)
  expect(outside).toEqual([])
})

test('can be installed', async ({ page, request }) => {
  await page.goto('/')
  const manifest = await (await request.get(await page.locator('link[rel=manifest]').getAttribute('href'))).json()
  expect(manifest).toMatchObject({ name: 'Owllet', display: 'standalone', start_url: '/', theme_color: '#244E35', background_color: '#F7F0D9' })
  for (const { src } of manifest.icons) expect((await request.get(src)).ok()).toBe(true)
})
