import { expect, test, type Page } from '@playwright/test'

test('revoking all devices revalidates another tab and Back cannot recover protected content', async ({ context, page }) => {
  let loginCount = 0
  let revokeCount = 0
  const revokedChecks: string[] = []
  await context.route('http://127.0.0.1:3000/api/v1/**', async route => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const headers = {
      'access-control-allow-origin': request.headers().origin ?? 'http://localhost:5183',
      'access-control-allow-headers': 'authorization,content-type',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const send = (data: unknown) => route.fulfill({ headers, json: { data } })
    const bearer = request.headers().authorization
    if (pathname === '/api/v1/auth/login') {
      const session = ++loginCount
      return send({ accessToken: `fixture-access-${session}`, refreshToken: `fixture-refresh-${session}` })
    }
    if (pathname === '/api/v1/sessions/revoke-all') {
      expect(bearer).toBe('Bearer fixture-access-1')
      revokeCount++
      return send({ revoked: 2 })
    }
    if (pathname === '/api/v1/me' && revokeCount) {
      if (bearer) revokedChecks.push(bearer)
      return route.fulfill({ headers, status: 401, json: { error: 'UNAUTHORIZED' } })
    }
    if (pathname === '/api/v1/auth/refresh') {
      expect(request.postDataJSON()).toEqual({ refreshToken: 'fixture-refresh-2' })
      return route.fulfill({ headers, status: 401, json: { error: 'UNAUTHORIZED' } })
    }
    if (pathname === '/api/v1/me') return send({ id: 'fixture-user', activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] })
    if (pathname === '/api/v1/sessions/current') return send({ id: 'fixture-session' })
    return send({ items: [] })
  })

  async function signIn(tab: Page) {
    await tab.goto('/login')
    await tab.getByLabel('Email').fill('person@example.test')
    await tab.getByLabel('Password', { exact: true }).fill('fixture-password')
    await tab.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(tab).toHaveURL(/\/dashboard\/individual$/)
  }

  await signIn(page)
  const other = await context.newPage()
  // The direct Bearer deployment supplies neither a shared session nor a cookie.
  await other.goto('/dashboard/individual')
  await expect(other).toHaveURL(/\/login$/)
  expect(loginCount).toBe(1)
  await signIn(other)
  await page.bringToFront()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Sign out everywhere' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(other).toHaveURL(/\/login$/)
  expect(revokeCount).toBe(1)
  expect(revokedChecks).toEqual(['Bearer fixture-access-2'])

  await page.goBack()
  await expect(page).toHaveURL(/\/login$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  const stored = await page.evaluate(async () => ({
    local: { ...localStorage },
    session: { ...sessionStorage },
    databases: await indexedDB.databases(),
    cookies: document.cookie,
  }))
  expect(JSON.stringify(stored)).not.toMatch(/fixture-(access|refresh)-/)
  expect(loginCount).toBe(2)
})
