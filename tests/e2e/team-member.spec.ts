import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockTeamMemberApi(page: Page, challenge = false) {
  const managementRequests: string[] = []
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/staff/') || pathname.startsWith('/api/v1/tasks') || pathname.startsWith('/api/v1/teams')) managementRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': 'http://localhost:5173', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
    const data = pathname === '/api/v1/auth/login' ? challenge ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'mock-challenge' } : { accessToken: 'mock-access', refreshToken: 'mock-refresh' }
      : pathname === '/api/v1/me' ? { id: 'mock-member', displayName: 'Example Member', activeRole: 'TEAM_MEMBER', roles: ['TEAM_MEMBER'] }
      : pathname === '/api/v1/notifications/unread-count' ? { count: 1 }
      : pathname === '/api/v1/sessions/current' ? { id: 'mock-session' }
      : pathname === '/api/v1/auth/mfa/status' ? { status: 'ENROLLED' }
      : pathname === '/api/v1/roles/me' ? { roles: ['TEAM_MEMBER'] }
      : pathname === '/api/v1/roles/active' ? { role: 'TEAM_MEMBER' }
      : {}
    await route.fulfill({ status: 200, headers, body: JSON.stringify(pathname.startsWith('/health') ? { status: 'ok' } : { data }) })
  })
  return managementRequests
}

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('member@example.test')
  await page.getByLabel('Password').fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

test('Team Member workspace shows assigned-work readiness without staff requests', async ({ page }) => {
  const requests = await mockTeamMemberApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/team-member$/)
  await expect(page.getByRole('heading', { name: 'My work' })).toBeVisible()
  await page.getByRole('link', { name: 'All assigned tasks' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized Team Member API required' })).toBeVisible()
  await page.getByRole('link', { name: 'Task board', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Task board readiness' })).toBeVisible()
  await page.getByRole('link', { name: 'Submit work', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Submit work unavailable' })).toBeDisabled()
  await page.getByRole('link', { name: 'My permissions' }).click()
  await expect(page.getByText('Work scope unavailable')).toBeVisible()
  expect(requests).toEqual([])
})

test('Team Member cannot enter Team Manager workspace through client navigation', async ({ page }) => {
  await mockTeamMemberApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/team-member$/)
  await page.evaluate(() => { history.pushState({}, '', '/staff/team-manager'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page).toHaveURL(/\/forbidden$/)
})

test('incomplete Team Member MFA challenge remains on login', async ({ page }) => {
  await mockTeamMemberApi(page, true)
  await signIn(page)
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
})

test('Team Member dashboard fits supported widths and passes accessibility scan', async ({ page }) => {
  await mockTeamMemberApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/team-member$/)
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `horizontal overflow at ${width}px`).toBe(false)
    if (width === 390) {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('navigation', { name: 'Workspace sections' })).not.toBeVisible()
      await page.screenshot({ path: 'docs/team-member/team-member-mocked-mobile.png', fullPage: true })
    }
    if (width === 768) await page.screenshot({ path: 'docs/team-member/team-member-mocked-tablet.png', fullPage: true })
    if (width === 1440) await page.screenshot({ path: 'docs/team-member/team-member-mocked-desktop.png', fullPage: true })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  const result = await new AxeBuilder({ page }).analyze()
  expect(result.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }))).toEqual([])
})
