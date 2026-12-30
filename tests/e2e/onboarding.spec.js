import { test, expect } from '@playwright/test'
import { NOW } from './helpers.js'

async function start(page, isIphone, choice = "Let's start") {
  await page.getByRole('button', { name: choice }).click()
  if (isIphone) await page.getByRole('button', { name: 'Continue without installing' }).click()
}
async function begin(page, isIphone, now = NOW) {
  await page.clock.install({ time: new Date(now) })
  await page.goto('/')
  await start(page, isIphone)
  await page.getByLabel('What should we call you?').waitFor()
}
const next = (page) => page.getByRole('button', { name: 'Continue', exact: true }).click()
const skip = (page) => page.getByRole('button', { name: 'Skip this step' }).click()
const iphone = (info) => info.project.name === 'iphone'

test('a full setup gives the right number', async ({ page }, info) => {
  await begin(page, iphone(info))
  await page.getByLabel('What should we call you?').fill('Ana')
  await expect(page.getByRole('heading', { name: 'About you' })).toBeVisible()
  await next(page)
  await page.getByLabel('How much money do you have right now?').fill('12,000')
  await page.getByLabel('How much of that is savings').fill('3000')
  await next(page)
  await page.getByLabel('How often are you paid?').selectOption('twice_monthly')
  await page.getByLabel('Usual amount').fill('15000')
  await next(page)
  await page.getByRole('button', { name: 'Add a bill' }).click()
  await expect(page.getByRole('button', { name: 'Finish' })).toHaveCount(0) // a half-typed bill cannot be lost
  await page.getByLabel('Bill name').fill('Internet')
  await page.getByLabel('Usual amount').fill('4500')
  await page.getByLabel('Next due date').fill('2027-01-10')
  await page.getByRole('button', { name: 'Add this bill' }).click()
  await expect(page.getByText('Internet')).toBeVisible()
  await page.getByRole('button', { name: 'Finish' }).click()

  await expect(page.getByRole('heading', { name: 'Good morning, Ana' })).toBeVisible()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')
  await expect(page.getByText('About ₱500 a day for 9 days')).toBeVisible()
  await page.getByText('How is this calculated?').click()
  const sums = page.getByRole('table', { name: 'How this is calculated' })
  await expect(sums.getByRole('row')).toContainText(['₱12,000', '₱3,000', 'Internet', '₱4,500'])
  await expect(page.getByRole('region', { name: 'Overview' }).getByText('My savings')).toBeVisible()

  await page.reload()
  await expect(page.getByTestId('safe-to-spend')).toHaveText('₱4,500')
})

test('every step can be skipped', async ({ page }, info) => {
  await begin(page, iphone(info))
  for (let i = 0; i < 3; i++) await skip(page)
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByRole('button', { name: 'Add how much you have now' }).first()).toBeVisible()
  await expect(page.getByTestId('safe-to-spend')).toHaveCount(0)
})

test('mistakes are explained and nothing typed is lost', async ({ page }, info) => {
  await begin(page, iphone(info))
  await next(page)
  await page.getByLabel('How much money do you have right now?').fill('1000')
  await page.getByLabel('How much of that is savings').fill('1500')
  await next(page)
  await expect(page.getByText('This is more than the money you have.')).toBeVisible()
  await page.getByLabel('How much of that is savings').fill('500')
  await next(page)
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('How much money do you have right now?')).toHaveValue('1000')
})

for (const [answer, asked] of [['Yes, it is included', 0], ['No, not yet', 1]]) {
  test(`set up on a payday, "${answer}"`, async ({ page }, info) => {
    await begin(page, iphone(info), '2027-01-15T10:00:00+08:00')
    await next(page)
    await page.getByLabel('How much money do you have right now?').fill('1000')
    await next(page)
    await page.getByLabel('How often are you paid?').selectOption('twice_monthly')
    await page.getByLabel('Usual amount').fill('15000')
    await page.getByLabel(answer).check()
    await next(page)
    await page.getByRole('button', { name: 'Finish' }).click()
    await expect(page.getByTestId('safe-to-spend')).toHaveText('₱1,000')
    await expect(page.getByText('Did your salary arrive?')).toHaveCount(asked)
  })
}

test('the first screen greets, and offers to start or bring a backup', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: "Hoot! I'm Diggy." })).toBeVisible()
  await expect(page.getByRole('main').getByRole('button')).toHaveText(['', "Let's start", 'I have a backup file']) // the first is Diggy
  const { width, height } = page.viewportSize()
  const diggy = await page.getByRole('button', { name: 'Say hi to Diggy' }).boundingBox()
  expect(Math.round(diggy.width)).toBe(280)
  expect(diggy.x + diggy.width / 2).toBeCloseTo(width / 2, 0)
  expect(diggy.y + diggy.height).toBeLessThanOrEqual((await page.getByRole('heading').boundingBox()).y)
  const last = await page.getByRole('button', { name: 'I have a backup file' }).boundingBox()
  expect(last.y + last.height).toBeLessThanOrEqual(height)
})

test('the first screen fits a short phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'I have a backup file' })).toBeInViewport({ ratio: 1 })
  expect((await page.getByRole('button', { name: 'Say hi to Diggy' }).boundingBox()).y).toBeGreaterThanOrEqual(0)
})

for (const [choice, reached] of [["Let's start", 'About you'], ['I have a backup file', 'Restore a backup']]) {
  test(`on an iPhone "${choice}" shows the install advice once, then goes on`, async ({ page }, info) => {
    test.skip(!iphone(info), 'iPhone only')
    await page.goto('/')
    await page.getByRole('button', { name: choice }).click()
    await expect(page.getByRole('heading', { name: 'Add Owllet to your Home Screen first' })).toBeFocused()
    await expect(page.getByRole('textbox')).toHaveCount(0)
    await page.getByRole('button', { name: 'Continue without installing' }).click()
    await expect(page.getByRole('heading', { name: reached })).toBeVisible()
  })
}

test('Back from the first step returns to the greeting, and typed text is kept', async ({ page }, info) => {
  await begin(page, iphone(info))
  await expect(page.getByRole('heading', { name: 'About you' })).toBeFocused()
  await page.getByLabel('What should we call you?').fill('Ana')
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByRole('heading', { name: "Hoot! I'm Diggy." })).toBeFocused()
  await page.getByRole('button', { name: "Let's start" }).click()
  await expect(page.getByLabel('What should we call you?')).toHaveValue('Ana')
})

test('the currency is fixed once a bill is added', async ({ page }, info) => {
  await page.goto('/')
  await start(page, iphone(info))
  await expect(page.getByLabel('Currency')).toBeEnabled()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Skip this step' }).click()
  await page.getByRole('button', { name: 'Add a bill' }).click()
  await page.getByLabel('Bill name').fill('Water')
  await page.getByLabel('Usual amount').fill('500')
  await page.getByLabel('Next due date').fill('2030-01-12')
  await page.getByRole('button', { name: 'Add this bill' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page.getByLabel('Currency')).toBeDisabled()
  await expect(page.getByText('Remove the bills you added to change this.')).toBeVisible()
})

for (const [device, size] of [['phone', null], ['narrow phone', { width: 360, height: 740 }], ['computer', { width: 1280, height: 900 }]]) {
  test(`the form keeps one size on every step, on a ${device}`, async ({ page }, info) => {
    if (size) await page.setViewportSize(size)
    await begin(page, iphone(info))
    const measure = async (button) => {
      const boxes = []
      for (const part of [page.getByRole('main'), page.getByRole('button', { name: 'Say hi to Diggy' }), page.getByRole('heading', { level: 1 }), page.getByRole('button', { name: button, exact: true })]) {
        const { x, y, width, height } = await part.boundingBox()
        boxes.push([x, y, width, height].map(Math.round))
      }
      return boxes
    }
    const first = await measure('Continue')
    await next(page)
    expect(await measure('Continue'), 'money').toEqual(first)
    await next(page)
    expect(await measure('Continue'), 'pay').toEqual(first)
    await page.getByLabel('How often are you paid?').selectOption('twice_monthly')
    // The longest step scrolls on a short screen, so there the button may sit lower.
    if (page.viewportSize().height > 700) expect(await measure('Continue'), 'pay, filled in').toEqual(first)
    await next(page)
    expect(await measure('Finish'), 'bills').toEqual(first)
  })
}

test('someone new sees no screen over the forest after setup', async ({ page }, info) => {
  await begin(page, iphone(info))
  for (let i = 0; i < 3; i++) await skip(page)
  await page.getByRole('button', { name: 'Finish' }).click()
  await expect(page.getByRole('region', { name: "Today's quests" })).toBeVisible()
  await page.waitForTimeout(400)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
