import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockAdminApi(page: Page, role = 'ADMIN', challenge = false) {
  const managementRequests: string[] = []
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/admin/')) managementRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': 'http://localhost:5173', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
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
  await page.getByLabel('Password').fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('Admin workspace shows real account services and blocks pending management requests', async ({ page }) => {
  const requests = await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/admin$/)
  await expect(page.getByRole('heading', { name: 'Operations workspace' })).toBeVisible()
  await expect(page.getByText('Example Admin')).toBeVisible()
  await page.getByRole('link', { name: 'All users' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Admin API required' })).toBeVisible()
  await expect(page.getByText('Records are unavailable until a documented, scoped list endpoint is mounted.')).toBeVisible()
  await page.getByRole('link', { name: 'Tasks', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Admin API required' })).toBeVisible()
  await page.getByRole('link', { name: 'My permissions' }).click()
  await expect(page.getByText('Action permissions and scope unavailable')).toBeVisible()
  await page.getByRole('link', { name: 'Categories', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Published categories' })).toBeVisible()
  await page.getByRole('link', { name: 'System status' }).click()
  await expect(page.getByText('/health/ready')).toBeVisible()
  expect(requests).toEqual([])
})

test('Admin active role cannot open Super Admin workspace', async ({ page }) => {
  await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/admin$/)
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

test('Admin workspace is responsive and accessible with mocked account data', async ({ page }) => {
  await mockAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/admin$/)
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(page.getByRole('heading', { name: 'Operations workspace' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `horizontal overflow at ${width}px`).toBe(false)
    if (width === 390) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).not.toBeVisible()
      await page.screenshot({ path: 'docs/admin/admin-mocked-mobile.png', fullPage: true })
    }
    if (width === 768) await page.screenshot({ path: 'docs/admin/admin-mocked-tablet.png', fullPage: true })
    if (width === 1440) await page.screenshot({ path: 'docs/admin/admin-mocked-desktop.png', fullPage: true })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => node.target) }))).toEqual([])
})
