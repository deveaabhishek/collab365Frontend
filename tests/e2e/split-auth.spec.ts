import { expect, test } from '@playwright/test'
import { PUBLIC_ROLES } from '../../src/constants/roles'

const cors = { 'access-control-allow-origin': '*' }
const routes = [
  { slug: 'login', heading: 'Welcome back' },
  { slug: 'register', heading: 'Create your account' },
]

test.beforeEach(async ({ page }) => {
  await page.route('**/api/v1/roles/public', route => route.fulfill({
    headers: cors,
    json: { data: { items: PUBLIC_ROLES.map(code => ({ code })) } },
  }))
})

for (const [width, imageCount] of [[1440, 4], [1024, 4], [768, 2], [390, 0]]) {
  test(`auth layout fits ${width}px with ${imageCount} visible collage photos`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const { slug, heading } of routes) {
      await page.goto('/' + slug)
      const main = page.getByRole('main')
      const collage = page.locator('.auth-collage')
      await expect(main.getByRole('heading', { name: heading, exact: true })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Collabs Moves 365 home' })).toBeVisible()
      await expect(page.getByRole('contentinfo')).toBeVisible()
      await expect(collage.locator('figure')).toHaveCount(4)

      if (imageCount) {
        await expect(collage.getByRole('heading', { name: 'Where great collaborations begin.' })).toBeVisible()
        await expect(collage.locator('figure:visible')).toHaveCount(imageCount)
        const collageRect = await collage.boundingBox()
        const formRect = await main.boundingBox()
        expect(formRect?.x).toBeGreaterThan((collageRect?.x ?? 0) + (collageRect?.width ?? 0))
        expect(await collage.locator('img').evaluateAll(images =>
          images.map(image => image.getAttribute('src')?.split('/').at(-1)),
        )).toEqual(['creators.webp', 'influencers.webp', 'brands.webp', 'brand-managers.webp'])
        for (const figure of await collage.locator('figure:visible').all()) {
          const photoRect = await figure.boundingBox()
          expect((photoRect?.x ?? 0) + (photoRect?.width ?? 0)).toBeLessThan(formRect?.x ?? 0)
        }
      } else {
        await expect(collage).toBeHidden()
        await expect(main.getByLabel('Email')).toBeInViewport()
      }

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const submit = main.getByRole('button', { name: slug === 'login' ? 'Sign in' : 'Create account', exact: true })
      await expect(submit).toBeEnabled()
      await submit.scrollIntoViewIfNeeded()
      await expect(submit).toBeInViewport()
    }
  })
}

test('parallax stays in the visual panel, stops on reduced motion, and cleans up on navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/login')
  const collage = page.locator('.auth-collage')
  const stage = collage.locator('.auth-collage-stage')
  const photo = collage.locator('figure').first()
  const particles = collage.locator('.auth-collage-sparks')
  const password = page.getByLabel('Password', { exact: true })
  await expect(stage).toHaveAttribute('aria-hidden', 'true')
  await expect(particles).toHaveCSS('pointer-events', 'none')
  await expect(particles.locator('span:visible')).toHaveCount(18)
  await expect(photo).toHaveCSS('animation-play-state', 'running')
  const initial = await password.boundingBox()
  const bounds = await stage.boundingBox()
  if (!bounds || !initial) throw new Error('The authentication layout did not load.')
  await page.mouse.move(bounds.x + bounds.width * .82, bounds.y + bounds.height * .32)
  const pointerX = () => collage.evaluate(node => node.style.getPropertyValue('--auth-pointer-x'))
  await expect.poll(async () => Number(await pointerX())).toBeGreaterThan(.35)
  expect(Number(await pointerX())).toBeLessThanOrEqual(1)
  await expect(collage.locator('.auth-collage-layer').first()).not.toHaveCSS('transform', 'none')
  expect(await password.boundingBox()).toEqual(initial)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(photo).toHaveCSS('animation-name', 'none')
  await expect(particles).toBeHidden()
  await expect.poll(pointerX).toBe('')
  await page.mouse.move(bounds.x + bounds.width * .72, bounds.y + bounds.height * .55)
  expect(await pointerX()).toBe('')
  await expect(collage.getByRole('heading', { name: 'Where great collaborations begin.' })).toBeVisible()

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(photo).toHaveCSS('animation-play-state', 'running')
  await page.mouse.move(bounds.x + bounds.width * .68, bounds.y + bounds.height * .31)
  await expect.poll(async () => Number(await pointerX())).toBeGreaterThan(.2)
  const handle = await collage.elementHandle()
  if (!handle) throw new Error('The collage element is missing.')
  await page.getByRole('link', { name: 'Collabs Moves 365 home' }).click()
  await expect(page.getByRole('heading', { name: 'Make your next collab count.' })).toBeVisible()
  expect(await handle.evaluate(node => {
    node.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: 500, clientY: 100 }))
    return new Promise(resolve => requestAnimationFrame(() => resolve(node.style.getPropertyValue('--auth-pointer-x'))))
  })).toBe('')
  await handle.dispose()
})

test('keyboard sign-in and staff verification continue through the same split layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const attempts: unknown[] = []
  await page.route('**/api/v1/auth/login', async route => {
    attempts.push(route.request().postDataJSON())
    await route.fulfill({ headers: cors, json: { data: { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'split-layout-fixture' } } })
  })
  await page.route('**/api/v1/auth/mfa/challenge/verify', async route => {
    attempts.push(route.request().postDataJSON())
    await route.fulfill({ headers: cors, status: 403, json: { error: 'FORBIDDEN' } })
  })
  await page.goto('/login')
  const email = page.getByLabel('Email')
  const password = page.getByLabel('Password', { exact: true })
  await email.fill('staff@example.test')
  await page.keyboard.press('Tab')
  await expect(password).toBeFocused()
  await password.fill('fixture-password')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Show password' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('fixture-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()

  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
  await expect(page.locator('.auth-collage')).toBeVisible()
  await main.getByLabel('Authenticator or recovery code').fill('123456')
  await main.getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(page.getByText('You do not have permission for this action.')).toBeVisible()
  expect(attempts).toEqual([
    { email: 'staff@example.test', password: 'fixture-password' },
    { challengeToken: 'split-layout-fixture', code: '123456' },
  ])
})
