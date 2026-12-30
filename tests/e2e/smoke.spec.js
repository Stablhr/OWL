import { test, expect } from '@playwright/test'

test('opens with the OWL title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('OWL')
  await expect(page.getByRole('main')).toBeVisible()
})
