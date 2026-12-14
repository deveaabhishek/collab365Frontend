import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function mockSuperAdminApi(page: Page) {
  const adminRequests: string[] = []
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/admin/')) adminRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': 'http://localhost:5173', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
    const data = pathname === '/api/v1/auth/login' ? { accessToken: 'mock-access', refreshToken: 'mock-refresh' }
      : pathname === '/api/v1/me' ? { id: 'mock-user', displayName: 'Test Admin', activeRole: 'SUPER_ADMIN', roles: ['SUPER_ADMIN'] }
      : pathname === '/api/v1/notifications/unread-count' ? { count: 2 }
      : pathname === '/api/v1/sessions/current' ? { id: 'mock-session' }
      : pathname === '/api/v1/auth/mfa/status' ? { status: 'ENROLLED' }
      : pathname === '/api/v1/roles/me' ? { roles: ['SUPER_ADMIN'] }
      : pathname === '/api/v1/roles/active' ? { role: 'SUPER_ADMIN' }
      : pathname === '/api/v1/categories' ? { items: [] }
      : {}
    await route.fulfill({ status: 200, headers, body: JSON.stringify(pathname.startsWith('/health') ? { status: 'ok' } : { data }) })
  })
  return adminRequests
}

test('Super Admin workspace uses documented account APIs and blocks pending management actions', async ({ page }) => {
  const adminRequests = await mockSuperAdminApi(page)
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Password').fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/staff\/super-admin$/)
  await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }))).toEqual([])
  await page.getByRole('link', { name: 'All users' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized admin API required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add new' })).toBeDisabled()
  await page.getByRole('link', { name: 'System health' }).click()
  await expect(page.getByRole('heading', { name: 'System health' }).last()).toBeVisible()
  await expect(page.getByText('/health/ready')).toBeVisible()
  await page.getByRole('link', { name: 'Roles and permissions' }).click()
  await expect(page.getByText('SUPER_ADMIN', { exact: true }).last()).toBeVisible()
  await page.getByRole('link', { name: 'Categories', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Published categories' })).toBeVisible()
  expect(adminRequests).toEqual([])
})

test('Super Admin mobile navigation opens and closes with Escape', async ({ page }) => {
  await mockSuperAdminApi(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Password').fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/\/staff\/super-admin$/)
  await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Workspace sections' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation', { name: 'Workspace sections' })).not.toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
})
