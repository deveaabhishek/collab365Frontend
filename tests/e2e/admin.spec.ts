import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockAdminApi(page: Page, role = 'ADMIN', challenge = false, countStatus = 200) {
  const managementRequests: string[] = []
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/admin/')) managementRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': request.headers()['origin'] ?? '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
    if (pathname === '/api/v1/notifications/unread-count' && countStatus !== 200) {
      return route.fulfill({ status: countStatus, headers, json: { error: 'FORBIDDEN' } })
    }
    const data = pathname === '/api/v1/auth/login' ? challenge ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'mock-challenge' } : { accessToken: 'mock-access', refreshToken: 'mock-refresh' }
      : pathname === '/api/v1/me' ? { id: 'mock-admin', displayName: 'Example Admin', activeRole: role, roles: [role] }
      : pathname === '/api/v1/notifications/unread-count' ? { count: 1 }
      : pathname === '/api/v1/sessions/current' ? { id: 'mock-session' }
      : pathname === '/api/v1/auth/mfa/status' ? { status: 'ENROLLED' }
      : pathname === '/api/v1/roles/me' ? { roles: [role] }
      : pathname === '/api/v1/roles/active' ? { role }
      : pathname === '/api/v1/categories' ? { items: [] }
      : {}
    await route.fulfill({ status: 200, headers, body: JSON.stringify(pathname.startsWith('/health') ? { status: 'ok' } : { data }) })
  })
  return managementRequests
}

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Password', { exact: true }).fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('Admin workspace shows real account services and blocks pending management requests', async ({ page }) => {
  const requests = await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Operations workspace' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Account settings for Example Admin' })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Workspace sections' })
  await nav.getByRole('button', { name: 'User Management' }).click()
  await nav.getByRole('link', { name: 'All assigned users' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Admin API required' })).toBeVisible()
  await expect(page.getByText(/This feature requires a scoped service on the backend/)).toBeVisible()
  await expect(page.getByRole('table')).toHaveCount(0)
  await nav.getByRole('button', { name: 'Team Operations' }).click()
  await nav.getByRole('button', { name: 'Task Management' }).click()
  await nav.getByRole('link', { name: 'Tasks', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Admin API required' })).toBeVisible()
  await nav.getByRole('button', { name: 'Overview' }).click()
  await page.getByRole('link', { name: 'My permissions' }).click()
  await expect(page.getByText('Action permissions and scope unavailable')).toBeVisible()
  await nav.getByRole('button', { name: 'Account & Security' }).click()
  await page.getByRole('link', { name: 'Categories', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Published categories' })).toBeVisible()
  await page.getByRole('link', { name: 'System status' }).click()
  await expect(page.getByText('/health/ready')).toBeVisible()
  expect(requests).toEqual([])
})

test('Admin active role cannot open Super Admin workspace', async ({ page }) => {
  await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  await page.evaluate(() => { history.pushState({}, '', '/staff/super-admin'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page).toHaveURL(/\/forbidden$/)
})

test('incomplete Admin MFA challenge never establishes a workspace session', async ({ page }) => {
  await mockAdminApi(page, 'ADMIN', true)
  await signIn(page)
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Operations workspace' })).not.toBeVisible()
})

test('Admin workspace is responsive and accessible with mocked account data', async ({ page }, testInfo) => {
  await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByRole('heading', { name: 'Operations workspace' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `horizontal overflow at ${width}px`).toBe(false)
    if (width === 390) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      const drawer = page.getByRole('dialog', { name: 'Admin navigation' })
      await expect(drawer.getByRole('button', { name: 'Close menu' })).toBeFocused()
      await expect(drawer.getByRole('button', { name: 'Sign out' })).toBeInViewport()
      await page.screenshot({ path: testInfo.outputPath('admin-mobile.png'), animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(drawer).not.toBeVisible()
      await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
    }
    if (width === 768) {
      await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
      await page.screenshot({ path: testInfo.outputPath('admin-tablet.png'), animations: 'disabled' })
    }
    if (width === 1440) {
      const users = page.getByRole('button', { name: 'User Management' })
      await users.focus()
      await users.press('Enter')
      const creators = page.getByRole('button', { name: 'Creators & Influencers' })
      await creators.press('Space')
      await expect(creators).toHaveAttribute('aria-expanded', 'true')
      await page.screenshot({ path: testInfo.outputPath('admin-desktop.png'), animations: 'disabled' })
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }))).toEqual([])
})

test('Admin sidebar stays usable when the server denies the unread count', async ({ page }) => {
  await mockAdminApi(page, 'ADMIN', false, 403)
  await signIn(page)
  const nav = page.getByRole('navigation', { name: 'Workspace sections' })
  await nav.getByRole('button', { name: 'Communication' }).click()
  const link = nav.getByRole('link', { name: 'My notifications' })
  await expect(link).toHaveAccessibleDescription('Unread count access denied')
  await expect(link).toContainText('—')
  await link.click()
  await expect(link).toHaveAttribute('aria-current', 'page')
  await page.evaluate(() => {
    history.pushState({ key: 'review-deep-link' }, '', '/staff/admin/modules/task-reviews')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(nav.getByRole('button', { name: 'Team Operations' })).toHaveAttribute('aria-expanded', 'true')
  await expect(nav.getByRole('button', { name: 'Task Management' })).toHaveAttribute('aria-expanded', 'true')
  await expect(nav.getByRole('link', { name: 'Task reviews' })).toHaveAttribute('aria-current', 'page')
})
