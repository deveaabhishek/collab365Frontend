import { test, expect } from '@playwright/test'
import { rolePath, USER_ROLES } from '../../src/constants/roles'

for (const width of [320, 1440]) {
  test(`password visibility controls fit and work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.route('**/api/v1/roles/public', route => route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { data: { items: [{ code: 'INDIVIDUAL' }] } },
    }))
    for (const [route, autocomplete] of [['/login', 'current-password'], ['/register', 'new-password']]) {
      await page.goto(route)
      const password = page.getByLabel('Password', { exact: true })
      const toggle = page.getByRole('button', { name: /^(Show|Hide) password$/ })
      await expect(password).toHaveAttribute('type', 'password')
      await expect(password).toHaveAttribute('autocomplete', autocomplete)
      await expect(toggle).toHaveAttribute('type', 'button')
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')

      const inputBox = await password.boundingBox()
      const buttonBox = await toggle.boundingBox()
      if (!inputBox || !buttonBox) throw new Error('The password controls are missing.')
      expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(inputBox.x + inputBox.width)
      expect(buttonBox.y + buttonBox.height / 2).toBeCloseTo(inputBox.y + inputBox.height / 2)
      expect(await password.evaluate(input => parseFloat(getComputedStyle(input).paddingRight)))
        .toBeGreaterThanOrEqual(inputBox.x + inputBox.width - buttonBox.x)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)

      await password.fill('password-fixture')
      await page.getByRole('button', { name: 'Show password' }).click()
      await expect(password).toHaveAttribute('type', 'text')
      await expect(toggle).toHaveAccessibleName('Hide password')
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      await password.focus()
      await page.keyboard.press('Tab')
      await expect(toggle).toBeFocused()
      await expect(toggle).toHaveCSS('outline-style', 'solid')
      await page.keyboard.press('Enter')
      await expect(password).toHaveAttribute('type', 'password')
      await expect(password).toHaveValue('password-fixture')
      await page.keyboard.press('Space')
      await expect(password).toHaveAttribute('type', 'text')
      await page.reload()
      await expect(password).toHaveAttribute('type', 'password')
    }
  })
}

test('public homepage and authentication navigation work without a preview gate', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Make your next collab count/i })).toBeVisible()
  await expect(page.getByText('Preview password')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Local preview' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Get Started' }).click()
  await expect(page).toHaveURL(/\/register$/)
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  await page.goto('/')
  await page.getByRole('link', { name: 'Login', exact: true }).first().click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await expect(page.getByRole('link', { name: /staff workspace preview/i })).toHaveCount(0)
  await page.getByRole('link', { name: "Who it's for" }).click()
  await expect(page).toHaveURL(/\/#who-its-for$/)
  await expect.poll(() => page.locator('#who-its-for').evaluate(section => section.getBoundingClientRect().top)).toBeLessThan(90)
})

test('former preview URLs cannot open staff workspaces', async ({ page }) => {
  for (const path of ['/preview', '/preview/super-admin', '/preview/admin', '/preview/team-member']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  }
})

test('audience cards use supported roles and registration', async ({ page }) => {
  await page.route('**/api/v1/roles/public', route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: { data: { items: [{ code: 'INFLUENCER' }, { code: 'INDIVIDUAL' }, { code: 'SUPER_ADMIN' }] } },
  }))
  await page.goto('/')
  await page.getByRole('link', { name: /^Creators Find people/ }).click()
  await expect(page).toHaveURL(/\/register\?role=INFLUENCER$/)
  await expect(page.getByRole('checkbox', { name: 'INFLUENCER', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'SUPER ADMIN', exact: true })).toHaveCount(0)
  await page.goto('/')
  await page.getByRole('link', { name: /^Companies & Individuals Find collaborators/ }).click()
  await expect(page).toHaveURL(/\/register$/)
})

test('public categories distinguish an API outage from an empty catalogue', async ({ page }) => {
  let available = false
  await page.route('**/api/v1/categories?*', route => route.fulfill({
    status: available ? 200 : 503,
    headers: { 'access-control-allow-origin': '*' },
    json: available ? { data: { items: [], total: 0 } } : { error: 'SERVICE_UNAVAILABLE' },
  }))
  await page.goto('/categories')
  await expect(page.getByRole('heading', { name: 'Explore categories' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('Categories could not be loaded.')
  await expect(page.getByText('No categories are available yet.')).toHaveCount(0)
  available = true
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('No categories are available yet.')).toBeVisible()
})

test('mobile menu reaches registration', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Sign Up' }).click()
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
})

test('homepage images load and layout fits supported widths', async ({ page }) => {
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const { overflow, brokenImages } = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      brokenImages: [...document.querySelectorAll('img')].filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src),
    }))
    expect(overflow, `horizontal overflow at ${width}px`).toBe(false)
    expect(brokenImages, `broken images at ${width}px`).toEqual([])
  }
})

test('all ten role dashboards require authentication', async ({ page }) => {
  for (const role of USER_ROLES) {
    await page.goto(rolePath[role])
    await expect(page).toHaveURL(/\/login$/)
  }
})
