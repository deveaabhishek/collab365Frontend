import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockTeamManagerApi(page: Page, challenge = false) {
  const managementRequests: string[] = []
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/admin/') || pathname.startsWith('/api/v1/teams') || pathname.startsWith('/api/v1/tasks')) managementRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': request.headers()['origin'] ?? '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
    const data = pathname === '/api/v1/auth/login' ? challenge ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'mock-challenge' } : { accessToken: 'mock-access', refreshToken: 'mock-refresh' }
      : pathname === '/api/v1/me' ? { id: 'mock-manager', displayName: 'Example Manager', activeRole: 'TEAM_MANAGER', roles: ['TEAM_MANAGER'] }
      : pathname === '/api/v1/notifications/unread-count' ? { count: 1 }
      : pathname === '/api/v1/sessions/current' ? { id: 'mock-session' }
      : pathname === '/api/v1/auth/mfa/status' ? { status: 'ENROLLED' }
      : pathname === '/api/v1/roles/me' ? { roles: ['TEAM_MANAGER'] }
      : pathname === '/api/v1/roles/active' ? { role: 'TEAM_MANAGER' }
      : {}
    await route.fulfill({ status: 200, headers, body: JSON.stringify(pathname.startsWith('/health') ? { status: 'ok' } : { data }) })
  })
  return managementRequests
}

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('manager@example.test')
  await page.getByLabel('Password', { exact: true }).fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('Team Manager workspace shows pending teams and tasks without management requests', async ({ page }) => {
  const requests = await mockTeamManagerApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Team operations' })).toBeVisible()
  await expect(page.getByText('Admin workspace', { exact: true })).toBeVisible()
  const nav = page.getByRole('navigation', { name: 'Workspace sections' })
  await expect(nav.getByRole('button', { name: 'User Management' })).toHaveCount(0)
  await nav.getByRole('button', { name: 'Team Operations' }).click()
  await nav.getByRole('link', { name: 'My teams' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Team Manager API required' })).toBeVisible()
  await nav.getByRole('button', { name: 'Task Management' }).click()
  await nav.getByRole('link', { name: 'Task board', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Team Manager API required' })).toBeVisible()
  await nav.getByRole('button', { name: 'Overview' }).click()
  await page.getByRole('link', { name: 'My permissions' }).click()
  await expect(page.getByText('Team scope unavailable')).toBeVisible()
  expect(requests).toEqual([])
})

test('Team Manager cannot open Admin workspace through client navigation', async ({ page }) => {
  const requests = await mockTeamManagerApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  await page.evaluate(() => { history.pushState({}, '', '/admin/modules/users'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByRole('heading', { name: 'Module unavailable' })).toBeVisible()
  expect(requests).toEqual([])
  await page.evaluate(() => { history.pushState({}, '', '/staff/admin'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page).toHaveURL(/\/forbidden$/)
})

test('incomplete Team Manager MFA challenge remains on login', async ({ page }) => {
  await mockTeamManagerApi(page, true)
  await signIn(page)
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
})

test('Team Manager dashboard fits supported widths and passes accessibility scan', async ({ page }, testInfo) => {
  await mockTeamManagerApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/admin$/)
  await expect(page.getByRole('heading', { name: 'Team operations' })).toBeVisible()
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `horizontal overflow at ${width}px`).toBe(false)
    if (width === 390) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).toBeVisible()
      await page.screenshot({ path: testInfo.outputPath('team-manager-mobile.png'), animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).not.toBeVisible()
    }
    if (width === 768) await page.screenshot({ path: testInfo.outputPath('team-manager-tablet.png'), animations: 'disabled' })
    if (width === 1440) await page.screenshot({ path: testInfo.outputPath('team-manager-desktop.png'), animations: 'disabled' })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  const result = await new AxeBuilder({ page }).analyze()
  expect(result.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }))).toEqual([])
})
