import { test, expect } from '@playwright/test'
import { example, NOW, settings } from './helpers.js'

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
