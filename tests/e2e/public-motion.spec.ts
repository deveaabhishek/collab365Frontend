import { expect, test, type Page } from '@playwright/test'
import { PUBLIC_ROLES } from '../../src/constants/roles'

const cors = { 'access-control-allow-origin': '*' }
const assets = ['creators', 'influencers', 'brands', 'influencer-managers', 'brand-managers', 'companies-individuals']

function mockPublicRoles(page: Page) {
  return page.route('**/api/v1/roles/public', route => route.fulfill({
    headers: cors,
    json: { data: { items: PUBLIC_ROLES.map(code => ({ code })) } },
  }))
}

test('hero and audience motion stays bounded, keyboard-accessible and decorative', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockPublicRoles(page)
  await page.addInitScript(() => {
    const instrumented = Object.assign(window, { heroFrames: 0 })
    const request = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = callback => request(timestamp => {
      if (callback.name === 'draw') instrumented.heroFrames++
      callback(timestamp)
    })
  })
  const frames = () => page.evaluate(() => Number(Reflect.get(window, 'heroFrames')))
  await page.goto('/')
  const hero = page.locator('.home-hero')
  const media = hero.locator('.home-hero-media')
  await expect(hero.getByRole('heading', { name: 'Make your next collab count.' })).toBeVisible()
  await expect(hero.getByRole('img')).toHaveAttribute('src', /hero-collaboration.*\.webp/)
  await expect(hero.locator('.hero-atmosphere')).toHaveAttribute('aria-hidden', 'true')
  await expect(hero.locator('canvas')).toHaveCSS('pointer-events', 'none')
  await expect.poll(frames).toBeGreaterThan(0)
  await expect(media.locator('img')).toHaveCSS('animation-play-state', 'running')
  const box = await media.boundingBox()
  if (!box) throw new Error('Hero photograph is missing.')
  await page.mouse.move(box.x + box.width * .75, box.y + box.height * .35)
  const heroTilt = () => hero.evaluate(node => parseFloat(node.style.getPropertyValue('--hero-tilt-y')))
  await expect.poll(heroTilt).toBeGreaterThan(.2)
  expect(Math.abs(await heroTilt())).toBeLessThanOrEqual(2)
  await page.mouse.move(1, 1)
  await expect.poll(async () => Math.abs(await heroTilt())).toBeLessThan(.1)

  await hero.getByRole('link', { name: 'Explore Platform' }).click()
  await expect(page).toHaveURL(/#who-its-for$/)
  const cards = page.locator('.home-audience-card')
  await expect(cards).toHaveCount(6)
  expect(await cards.locator('img').evaluateAll(images => images.map(image => image.getAttribute('src')?.split('/').at(-1))))
    .toEqual(assets.map(name => name + '.webp'))
  await expect(hero).not.toHaveAttribute('data-motion-active')
  const paused = await frames()
  await page.waitForTimeout(120)
  expect(await frames()).toBe(paused)

  const first = cards.first()
  await first.hover({ position: { x: 30, y: 50 } })
  const cardTilt = () => first.evaluate(node => parseFloat(node.style.getPropertyValue('--card-rotate-y')))
  await expect.poll(cardTilt).toBeLessThan(-.5)
  expect(Math.abs(await cardTilt())).toBeLessThanOrEqual(4)
  await expect(first.locator('img')).toHaveCSS('transform', /matrix\(1\.04/)
  await page.mouse.move(2, 2)
  await expect(first).toHaveCSS('transform', 'none')
  await first.focus()
  await page.keyboard.press('Tab')
  await expect(cards.nth(1)).toBeFocused()
  await expect(cards.nth(1)).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/register\?role=INFLUENCER$/)
  await expect(page.getByRole('radio', { name: 'INFLUENCER', exact: true })).toBeChecked()
  const unmounted = await frames()
  await page.waitForTimeout(120)
  expect(await frames()).toBe(unmounted)
})

test('reduced motion keeps the hero, anchor sections and forms immediately usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await mockPublicRoles(page)
  await page.goto('/#who-its-for')
  await expect(page.locator('.home-hero img')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.hero-atmosphere')).toBeHidden()
  await expect(page.locator('.home-audience-card').first()).toHaveCSS('animation-name', 'none')
  await expect(page.getByRole('heading', { name: 'Find the right people for your work' })).toBeInViewport()
  await page.goto('/register')
  await expect(page.locator('.public-interior--auth main > section')).toHaveCSS('animation-name', 'none')
  await expect(page.getByRole('checkbox', { name: /Brand, Brand Manager/ })).toBeVisible()
})

for (const width of [375, 390, 768, 1440, 1920]) {
  test(`public motion fits the ${width}px layout and effective browser zoom widths`, async ({ page }) => {
    await mockPublicRoles(page)
    for (const zoom of width === 1440 ? [0.8, 1, 1.25] : [1]) {
      // Browser zoom changes how many CSS pixels fit in the viewport.
      const effectiveWidth = Math.round(width / zoom)
      await page.setViewportSize({ width: effectiveWidth, height: Math.round(900 / zoom) })
      await page.goto('/')
      const title = page.getByRole('heading', { name: 'Make your next collab count.' })
      const photo = page.locator('.home-hero-media img')
      await expect(title).toBeVisible()
      await expect(photo).toBeVisible()
      const headingBox = await title.boundingBox()
      const imageBox = await photo.boundingBox()
      if (!headingBox || !imageBox) throw new Error('Hero content is missing.')
      expect(headingBox.x + headingBox.width <= imageBox.x || headingBox.y + headingBox.height <= imageBox.y).toBe(true)
      await expect(page.getByRole('list').filter({ has: page.getByRole('heading', { name: 'Creators', exact: true }) }).getByRole('listitem')).toHaveCount(6)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(effectiveWidth)
      for (const route of ['/login', '/register']) {
        await page.goto(route)
        await expect(page.getByLabel('Password', { exact: true })).toBeVisible()
        await expect(page.getByRole('contentinfo')).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(effectiveWidth)
      }
    }
  })
}

test('animated auth pages preserve login and registration payloads', async ({ page }) => {
  await mockPublicRoles(page)
  const attempts: unknown[] = []
  await page.route('**/api/v1/auth/login', async route => {
    attempts.push(route.request().postDataJSON())
    await route.fulfill({ headers: cors, status: 401, json: { error: 'INVALID_CREDENTIALS' } })
  })
  await page.route('**/api/v1/auth/register', async route => {
    attempts.push(route.request().postDataJSON())
    await route.fulfill({ headers: cors, status: 201, json: { data: {} } })
  })
  await page.goto('/login')
  await page.getByLabel('Email').fill('motion@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('fixture-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText('The email or password is incorrect.')).toBeVisible()
  await page.getByRole('link', { name: 'Create an account', exact: true }).click()
  await page.getByLabel('Display name').fill('Motion Fixture')
  await page.getByLabel('Email').fill('motion@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  const brand = page.getByRole('radio', { name: 'BRAND', exact: true })
  const combined = page.getByRole('checkbox', { name: /Brand, Brand Manager/ })
  await brand.check()
  await expect(brand).toBeChecked()
  await combined.check()
  await expect(brand).not.toBeChecked()
  await expect(combined).toBeChecked()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  expect(attempts).toEqual([
    { email: 'motion@example.test', password: 'fixture-password' },
    { displayName: 'Motion Fixture', email: 'motion@example.test', password: 'fixture-password', roles: [...PUBLIC_ROLES] },
  ])
})
