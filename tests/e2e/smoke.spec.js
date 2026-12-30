import { test, expect } from '@playwright/test'

test('opens with the Owllet title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Owllet')
  await expect(page.getByRole('main')).toBeVisible()
})
