import { test, expect } from '@playwright/test'
import { createServer } from 'vite'

const apiOrigin = 'https://directory.example.test'

test('staff MFA warms account directories and the account drawer uses directory fields', async ({ page }, testInfo) => {
  const frontend = await createServer({
    mode: 'development',
    cacheDir: testInfo.outputPath('vite-cache'),
    define: {
      __CM365_API_CONFIG__: JSON.stringify({
        environment: 'local', mode: 'http', baseUrl: apiOrigin, apiVersion: '/api/v1', timeoutMs: 15000, withCredentials: false,
      }),
    },
    server: { host: '127.0.0.1', port: 0, strictPort: true, watch: null },
  })

  try {
    await frontend.listen()
    const address = frontend.httpServer?.address()
    if (!address || typeof address === 'string') throw new Error('Test frontend did not bind a TCP port.')
    const frontendOrigin = `http://127.0.0.1:${address.port}`
    const requests: { role: string | null; bearer: string | undefined }[] = []
    const sample = {
      id: 'fixture-account-id', email: 'creator@example.test', displayName: 'Fixture Creator', accountType: 'PUBLIC',
      status: 'ACTIVE', emailVerified: false, createdAt: '2026-12-17T10:00:00.000Z',
      roles: ['BRAND', 'COMPANY', 'INFLUENCER', 'INFLUENCER_MANAGER'],
    }
    await page.route(`${apiOrigin}/**`, async route => {
      const request = route.request()
      const url = new URL(request.url())
      const headers = {
        'access-control-allow-origin': frontendOrigin,
        'access-control-allow-headers': 'authorization,content-type',
        'access-control-allow-methods': 'GET,POST,OPTIONS',
      }
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      let data: unknown = {}
      switch (url.pathname) {
        case '/api/v1/auth/login':
          data = { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'browser-fixture-challenge' }
          break
        case '/api/v1/auth/mfa/challenge/verify':
          data = { accessToken: 'browser-fixture-access', refreshToken: 'browser-fixture-refresh' }
          break
        case '/api/v1/me':
          data = { id: 'fixture-staff', activeRole: 'SUPER_ADMIN', roles: ['SUPER_ADMIN'] }
          break
        case '/api/v1/admin/users': {
          const role = url.searchParams.get('role')
          requests.push({ role, bearer: request.headers().authorization })
          expect(url.searchParams.get('page')).toBe('1')
          expect(url.searchParams.get('size')).toBe('20')
          const items = !role || sample.roles.includes(role) ? [sample] : []
          data = { items, page: 1, size: 20, total: items.length, hasMore: false }
          break
        }
      }
      await route.fulfill({ headers, json: { data } })
    })

    await page.goto(`${frontendOrigin}/login`)
    await page.getByLabel('Email').fill('staff@example.test')
    await page.getByLabel('Password', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
    expect(requests).toEqual([])

    await page.getByLabel('Authenticator or recovery code').fill('123456')
    await page.getByRole('button', { name: 'Verify', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
    await expect.poll(() => requests.length).toBe(10)
    expect(requests[0]).toEqual({ role: null, bearer: 'Bearer browser-fixture-access' })
    expect(requests.every(request => request.bearer === 'Bearer browser-fixture-access')).toBe(true)

    const nav = page.getByRole('navigation', { name: 'Workspace sections' })
    await nav.getByRole('button', { name: 'User Management' }).click()
    await nav.getByRole('button', { name: 'Creators & Influencers' }).click()
    await nav.getByRole('link', { name: 'Influencers', exact: true }).click()
    await expect(page).toHaveURL(/\/super-admin\/modules\/influencers$/)
    const row = page.getByRole('row').filter({ hasText: 'Fixture Creator' })
    await expect(row.getByText('Not verified')).toBeVisible()
    await row.getByText('+2 more').click()
    await expect(row.getByText('Influencer Manager', { exact: true })).toBeVisible()
    await row.getByRole('button', { name: 'View account for Fixture Creator' }).click()
    const drawer = page.getByRole('dialog', { name: 'Fixture Creator' })
    await expect(drawer.getByText('fixture-account-id')).toBeVisible()
    await expect(drawer.getByText('Brand, Company, Influencer, Influencer Manager')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await nav.getByRole('link', { name: 'Influencer managers', exact: true }).click()
    await expect(page.getByRole('row').filter({ hasText: 'Fixture Creator' })).toBeVisible()
    expect(requests).toHaveLength(10)
  } finally {
    await frontend.close()
  }
})
