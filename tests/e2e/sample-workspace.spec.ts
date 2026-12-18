import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const enabled = process.env.PLAYWRIGHT_SAMPLE_WORKSPACE === '1'

async function signIn(page: Page, role: 'SUPER_ADMIN' | 'TEAM_MEMBER') {
  const writes: string[] = []
  await page.route('**/api/v1/**', route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.method() !== 'GET' && request.method() !== 'OPTIONS' && !path.endsWith('/auth/login')) writes.push(path)
    const data = path.endsWith('/auth/login') ? { accessToken: 'sample-test-access', refreshToken: 'sample-test-refresh' }
      : path.endsWith('/me') && !path.endsWith('/roles/me') ? { activeRole: role, roles: [role] }
        : path.endsWith('/unread-count') ? { count: 0 } : {}
    return route.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { data } })
  })
  await page.route('**/health/ready', route => route.fulfill({
    headers: { 'access-control-allow-origin': '*' }, json: { status: 'ok' },
  }))
  await page.goto('/login')
  await page.getByLabel('Email').fill('staff@example.test')
  await page.getByLabel('Password', { exact: true }).fill('fixture-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(role === 'SUPER_ADMIN' ? '/super-admin' : '/team-member')
  return writes
}

async function navigate(page: Page, path: string) {
  await page.evaluate(target => {
    history.pushState({}, '', target)
    dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

test('sample workspace respects the environment opt-in and excludes user management', async ({ page }) => {
  await page.goto('/super-admin/modules/campaigns')
  await expect(page).toHaveURL('/login')
  await signIn(page, 'SUPER_ADMIN')
  await expect(page.getByText(/Sample workspace data/)).toHaveCount(enabled ? 1 : 0)
  await navigate(page, '/super-admin/modules/users')
  await expect(page.getByRole('heading', { name: 'User directory unavailable' })).toBeVisible()
  await expect(page.getByText(/Sample workspace data/)).toHaveCount(0)
  await expect(page.getByRole('table')).toHaveCount(0)
  await page.route('**/api/v1/notifications?*', route => route.fulfill({
    status: 503, headers: { 'access-control-allow-origin': '*' }, json: { error: 'SERVICE_UNAVAILABLE' },
  }))
  await navigate(page, '/super-admin/notifications')
  await expect(page.getByText('Notifications could not be loaded.')).toBeVisible()
  await expect(page.getByText(/Sample workspace data/)).toHaveCount(0)
})

test.describe('enabled sample workspace', () => {
  test.skip(!enabled, 'Run with PLAYWRIGHT_SAMPLE_WORKSPACE=1.')

  test('filters and exports a report, then filters campaigns and paginates activity', async ({ page }) => {
    const writes = await signIn(page, 'SUPER_ADMIN')
    await navigate(page, '/super-admin/modules/reports')
    await expect(page.getByRole('region', { name: 'Sample campaign and workload chart' })).toBeVisible()
    const recordCount = page.getByRole('status').filter({ hasText: /sample records/ })
    const allRecords = await recordCount.textContent()
    await page.getByLabel('Reporting period').selectOption('2026-12')
    await expect(recordCount).not.toHaveText(allRecords ?? '')
    await expect(page.getByText(/Change from Nov 2026/)).toBeVisible()
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export sample CSV' }).click()])
    const contents = await readFile(await download.path(), 'utf8')
    expect(contents).toContain('Sample Data')
    expect(contents).toContain('New Year Focus Kit')
    expect(contents).not.toContain('Small Batch Tableware')

    await navigate(page, '/super-admin/modules/campaigns')
    await page.getByLabel('Search sample records').fill('Small Batch')
    await expect(page.getByRole('row').filter({ hasText: 'Small Batch Tableware' })).toHaveCount(1)
    await page.getByRole('button', { name: 'View details for Small Batch Tableware' }).press('Enter')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Filter sample records by status' }).selectOption('Active')
    await expect(page.getByText('No sample records match the selected filters.')).toBeVisible()

    await navigate(page, '/super-admin/modules/platform-activity')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page.getByText('Page 2', { exact: true })).toBeVisible()
    await page.getByLabel('Event category').selectOption('Review')
    await expect(page.getByText('Page 1', { exact: true })).toBeVisible()

    await navigate(page, '/super-admin/modules/financial-dashboard')
    await expect(page.getByRole('region', { name: 'Sample revenue and expense chart' })).toBeVisible()
    await expect(page.getByText('Illustrative net', { exact: true })).toBeVisible()
    await navigate(page, '/super-admin/modules/transactions')
    await expect(page.getByText(/Sample workspace data/)).toHaveCount(0)
    expect(writes).toEqual([])
  })

  test('edits a sample task locally and browses the mobile calendar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 840 })
    const writes = await signIn(page, 'TEAM_MEMBER')
    await navigate(page, '/team-member/modules/all-tasks')
    const detail = page.getByRole('button', { name: /View details for/ }).first()
    await detail.click()
    const dialog = page.getByRole('dialog')
    const status = dialog.getByLabel('Sample task status')
    const initial = await status.inputValue()
    const changed = initial === 'Blocked' ? 'In progress' : 'Blocked'
    await status.selectOption(changed)
    await expect(status).toHaveValue(changed)
    await dialog.getByRole('button', { name: 'Close' }).click()
    await navigate(page, '/team-member/modules/task-calendar')
    await expect(page.getByRole('heading', { name: 'Sample work calendar' })).toBeVisible()
    const day = page.getByRole('button', { name: /17 Dec 2026, \d+ sample events/ })
    await day.click()
    await expect(day).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await navigate(page, '/team-member/modules/all-tasks')
    await page.getByRole('button', { name: /View details for/ }).first().click()
    await expect(page.getByLabel('Sample task status')).toHaveValue(changed)
    expect(writes).toEqual([])
  })
})
