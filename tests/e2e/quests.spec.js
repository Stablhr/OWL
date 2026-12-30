import { test, expect } from '@playwright/test'
import { example, open, tx } from './helpers.js'

const TODAY = '2027-01-06'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const card = (page) => page.getByRole('region', { name: "Today's quests" })
const quests = (page) => card(page).getByRole('listitem')
const message = (page) => page.getByTestId('message')
const dialog = (page, name) => page.getByRole('dialog', { name })
const picked = (...list) => ({ days: [{ id: TODAY, points: null, nothingSpent: false, quests: list }] })

async function spend(page) {
  await button(page, 'Add').click()
  await page.getByLabel('Amount', { exact: true }).fill('100')
  await page.getByRole('radio', { name: 'Food' }).check()
  await button(page, 'Save').click()
}
async function water(page, amount) {
  await button(page, 'Water your Laptop tree').click()
  await page.getByLabel('How much?').fill(amount)
  await button(page, 'Save').click()
}

test('recording an expense says "Saved. +10" and ticks the first quest', async ({ page }) => {
  await open(page, example())
  await expect(quests(page)).toHaveText([/^Record today's spending/, 'Water your Laptop tree', 'Check that your balance is right'])
  await expect(card(page).getByText('0 of 50 points')).toBeVisible()
  await spend(page)
  await expect(message(page)).toHaveText('Saved. +10')
  await expect(quests(page).first()).toHaveText("Done: Record today's spending")
  await expect(card(page).getByText('10 of 50 points')).toBeVisible()
  // A second one earns nothing, and nothing mentions the limit.
  await page.clock.fastForward('00:07')
  await expect(message(page)).toHaveCount(0)
  await spend(page)
  await expect(message(page)).toHaveText('Saved')
  await page.waitForTimeout(600)
  await expect(message(page)).toHaveText('Saved')
})

test('deleting the record takes the points back and reopens the quest; Undo returns both', async ({ page }) => {
  await open(page, example())
  await spend(page)
  await expect(message(page)).toHaveText('Saved. +10')
  await page.getByRole('region', { name: 'Recent' }).getByRole('button', { name: /^Food/ }).click()
  await button(page, 'Delete').click()
  await expect(message(page)).toHaveText('Deleted')
  await expect(card(page).getByText('0 of 50 points')).toBeVisible()
  await expect(button(page, "Record today's spending")).toBeVisible()
  await button(page, 'Undo').click()
  await expect(message(page)).toHaveText('Restored. +10')
  await expect(card(page).getByText('10 of 50 points')).toBeVisible()
})

test('"I spent nothing today" earns 10 and can be undone', async ({ page }) => {
  await open(page, example())
  await button(page, 'I spent nothing today').click()
  await expect(message(page)).toHaveText('Nothing spent today. +10')
  await expect(quests(page).first()).toHaveText("Done: Record today's spending")
  await button(page, 'Undo').click()
  await expect(button(page, 'I spent nothing today')).toBeVisible()
})

for (const [quest, label, title] of [
  [{ kind: 'record' }, "Record today's spending", 'Add'],
  [{ kind: 'bill', id: 'b1', dueDate: '2027-01-10' }, 'Get ready for Internet', /Internet/],
  [{ kind: 'start' }, 'Add how much you have now', /balance|have/i],
  [{ kind: 'check' }, 'Check that your balance is right', /balance|have/i],
  [{ kind: 'plant' }, 'Plant your first tree', 'New goal'],
  [{ kind: 'water', id: 'g1' }, 'Water your Laptop tree', /Laptop/],
  [{ kind: 'budget' }, 'Set a budget', /budget/i],
]) {
  test(`"${label}" (${quest.kind}) opens its form`, async ({ page }) => {
    await open(page, { ...example(), ...picked(quest) })
    await button(page, label).click()
    await expect(dialog(page, title)).toBeVisible()
  })
}

test('the backup quest opens the backup part of Settings', async ({ page }) => {
  await open(page, { ...example(), ...picked({ kind: 'backup' }) })
  await button(page, 'Make a backup').click()
  await expect(page).toHaveURL('/settings#backup')
  await expect(button(page, 'Export a backup')).toBeInViewport()
})

test('the payday quest moves to the question', async ({ page }) => {
  await open(page, { ...example(), now: '2027-01-15T10:00:00+08:00' })
  await button(page, 'Tell Diggy if your pay arrived').click()
  await expect(page.getByRole('heading', { name: 'Did your salary arrive?' })).toBeFocused()
})

test('answering payday shows +10 although it has no message of its own', async ({ page }) => {
  await open(page, { ...example(), now: '2027-01-15T10:00:00+08:00' })
  await button(page, 'Yes, it arrived').click()
  await expect(message(page)).toHaveText('+10 points')
})

test('finishing the last quest shows "All done for today" and Diggy celebrates', async ({ page }) => {
  await open(page, { ...example(), ...picked({ kind: 'record' }) })
  await button(page, 'I spent nothing today').click()
  await expect(page.locator('main [data-act]:visible')).toHaveAttribute('data-act', 'party')
  await expect(card(page).getByText('All done for today')).toBeVisible()
})

test('new quests appear after midnight, and yesterday stays counted', async ({ page }) => {
  await open(page, { ...example(), now: '2027-01-06T23:58:00+08:00' })
  await button(page, 'I spent nothing today').click()
  await expect(card(page).getByText('10 of 50 points')).toBeVisible()
  await page.clock.fastForward('03:00')
  await expect(card(page).getByText('0 of 50 points')).toBeVisible()
  await expect(button(page, "Record today's spending")).toBeVisible()
  await page.goto('/forest')
  await expect(page.getByText('Level 1, 40 points to level 2')).toBeVisible()
})

test('watering the tree to 50% says "Your Laptop tree has 2 fruits."', async ({ page }) => {
  await open(page, example())
  await water(page, '2000')
  await expect(message(page)).toContainText('Your Laptop tree has 2 fruits. +20')
})

test('a quest whose goal was deleted still reads correctly and can be finished', async ({ page }) => {
  await open(page, { ...example(), ...picked({ kind: 'water', id: 'gone' }) })
  await button(page, 'Add to a goal').click()
  await expect(page).toHaveURL('/goals')
  await button(page, 'Add money').click()
  await page.getByLabel('How much?').fill('10')
  await button(page, 'Save').click()
  await expect(message(page)).toContainText('+20')
  await page.goto('/')
  await expect(quests(page)).toHaveText(['Done: Add to a goal'])
})

const cheers = (page, name) => page.getByRole('dialog', { name })
const earned = (points) => ({ days: [{ id: '2027-01-05', points, quests: null, nothingSpent: false }] })
const fresh = { celebratedLevel: 1, celebratedGoals: [] }

test('a level up appears after the form closes, once', async ({ page }) => {
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await expect(card(page)).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await spend(page)
  await expect(cheers(page, 'Level 2')).toBeVisible()
  await expect(cheers(page, 'Level 2')).toContainText('Your forest now has flowers.')
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await expect(cheers(page, 'Level 2').locator('[data-act]')).toHaveAttribute('data-act', 'party')
  await button(page, 'Keep growing').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(card(page)).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('losing the points again lowers the level, and it is not celebrated twice', async ({ page }) => {
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await button(page, 'I spent nothing today').click()
  await button(page, 'Keep growing').click()
  await button(page, 'Undo').click()
  await expect(page.getByRole('link', { name: /^Level 1,/ })).toBeVisible()
  await button(page, 'I spent nothing today').click()
  await expect(page.getByRole('link', { name: /^Level 2,/ })).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('a goal reaching 100% and a level up share one screen', async ({ page }) => {
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await water(page, '7000')
  const screen = cheers(page, 'Your Laptop tree is fully grown')
  await expect(screen).toContainText('You reached your goal.')
  await expect(screen).toContainText('Level 2')
  await button(page, 'Keep growing').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('it closes by keyboard, and focus returns to the page', async ({ page }) => {
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await button(page, 'Add').focus() // Safari does not focus a button that is tapped
  await page.keyboard.press('Enter')
  await page.getByLabel('Amount', { exact: true }).fill('100')
  await page.getByRole('radio', { name: 'Food' }).check()
  await button(page, 'Save').click()
  await expect(cheers(page, 'Level 2')).toBeVisible()
  await expect(button(page, 'Keep growing')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Add')).toBeFocused()
})

test('the first open after updating shows the grown forest once, and no level screens', async ({ page }) => {
  const full = { ...example().goals[0], id: 'g2', name: 'Phone', target: 100000 }
  const { goals, transactions } = example()
  await open(page, {
    ...example(), goals: [...goals, full], transactions: [...transactions, tx('goal_in', 100000, { goalId: 'g2' })],
    ...earned(320), settings: { ...fresh, forestIntroSeen: false },
  })
  const screen = cheers(page, 'Your forest has grown')
  await expect(screen).toContainText("It grew from what you've already done. You start at level 4, Forest Friend, with 2 trees.")
  await button(page, 'Keep growing').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(card(page)).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('the first open after updating, with nothing grown yet, does not claim it has', async ({ page }) => {
  await open(page, { settings: { ...fresh, forestIntroSeen: false } })
  await expect(cheers(page, 'Your Home is now a forest')).toContainText('It grows as you save and record.')
})

test('the celebration fits a small phone, and scrolls at 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await spend(page)
  await expect(button(page, 'Keep growing')).toBeInViewport({ ratio: 1 })
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  await button(page, 'Keep growing').scrollIntoViewIfNeeded()
  await expect(button(page, 'Keep growing')).toBeInViewport({ ratio: 1 })
  expect(await page.getByRole('dialog').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
})

test('Undo is still offered after a level up covered the message', async ({ page }) => {
  await open(page, { ...example(), ...earned(45), settings: fresh })
  await button(page, 'I spent nothing today').click()
  await expect(button(page, 'Keep growing')).toBeVisible()
  await page.clock.runFor(10_000) // reading the screen
  await button(page, 'Keep growing').click()
  await expect(message(page)).toHaveText('Nothing spent today. +10')
  await button(page, 'Undo').click()
  await expect(button(page, 'I spent nothing today')).toBeVisible()
})

test('finishing a quest by keyboard keeps the place on the page', async ({ page }) => {
  await open(page, example())
  await button(page, 'I spent nothing today').focus()
  await page.keyboard.press('Enter')
  await expect(button(page, "Done: Record today's spending")).toBeFocused()
  await button(page, 'Water your Laptop tree').focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('How much?').fill('10')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(button(page, 'Done: Water your Laptop tree')).toBeFocused()
})
