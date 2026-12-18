import { expect, test } from '@playwright/test'
import { createServer } from 'vite'

const apiOrigin = 'https://persistent-session.example.test'
const storageKey = 'cm365.auth.session.v1'

test('opt-in tab session restores the exact route, rotates credentials, and is removed on logout', async ({ context, page }, testInfo) => {
  const frontend = await createServer({
    mode: 'development',
    cacheDir: testInfo.outputPath('vite-cache'),
    define: {
      'import.meta.env.VITE_AUTH_SESSION_STORAGE': JSON.stringify('true'),
      __CM365_API_CONFIG__: JSON.stringify({
        environment: 'local', mode: 'http', baseUrl: apiOrigin, apiVersion: '/api/v1', timeoutMs: 15000, withCredentials: false,
      }),
    },
    server: { host: '127.0.0.1', port: 0, strictPort: true, watch: null },
  })
  try {
    await frontend.listen()
    const address = frontend.httpServer?.address()
    if (!address || typeof address === 'string') throw new Error('Test frontend did not bind a port.')
    const origin = `http://127.0.0.1:${address.port}`
    const dashboard = '/dashboard/individual'
    const settings = dashboard + '/settings'
    let access = 'fixture-access-1'
    let refresh = 'fixture-refresh-1'
    let activeRole = 'INDIVIDUAL'
    let signIns = 0
    let rotations = 0
    let revocations = 0
    let switches = 0
    let expired = false
    let unavailable = false
    let uncertainRefresh = false
    let holdMe = false
    let releaseMe: (() => void) | undefined
    let releaseRevocation: (() => void) | undefined
    await context.route(`${apiOrigin}/**`, async route => {
      const request = route.request()
      const { pathname } = new URL(request.url())
      const headers = {
        'access-control-allow-origin': origin,
        'access-control-allow-headers': 'authorization,content-type',
        'access-control-allow-methods': 'GET,POST,OPTIONS',
      }
      if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      const send = (data: unknown) => route.fulfill({ headers, json: { data } })
      if (pathname === '/api/v1/auth/login') {
        signIns++
        if (request.postDataJSON().email === 'staff@example.test') {
          return send({ next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'fixture-staff-challenge' })
        }
        return send({ accessToken: access, refreshToken: refresh })
      }
      if (pathname === '/api/v1/auth/mfa/challenge/verify') {
        expect(request.postDataJSON()).toEqual({ challengeToken: 'fixture-staff-challenge', code: '123456' })
        return send({ accessToken: access, refreshToken: refresh })
      }
      if (pathname === '/api/v1/auth/refresh') {
        expect(request.postDataJSON()).toEqual({ refreshToken: refresh })
        rotations++
        if (uncertainRefresh) return route.fulfill({ status: 503, headers })
        access = `fixture-access-${rotations + 1}`
        refresh = `fixture-refresh-${rotations + 1}`
        expired = false
        return send({ accessToken: access, refreshToken: refresh })
      }
      if (pathname === '/api/v1/me' && holdMe) {
        holdMe = false
        await new Promise<void>(resolve => { releaseMe = resolve })
      }
      if (pathname === '/api/v1/me' && unavailable) return route.fulfill({ status: 503, headers })
      if (request.headers().authorization !== `Bearer ${access}` || expired || revocations) {
        return route.fulfill({ status: 401, headers, json: { error: 'UNAUTHORIZED' } })
      }
      if (pathname === '/api/v1/me') return send({ id: 'fixture-user', activeRole,
        roles: activeRole === 'SUPER_ADMIN' ? [activeRole] : ['INDIVIDUAL', 'INFLUENCER'] })
      if (pathname === '/api/v1/auth/switch-role') {
        switches++
        expect(request.postDataJSON()).toEqual({ role: 'INFLUENCER' })
        activeRole = 'INFLUENCER'
        access = 'fixture-access-switched'
        return send({ accessToken: access })
      }
      if (pathname === '/api/v1/sessions/revoke-all') {
        revocations++
        await new Promise<void>(resolve => { releaseRevocation = resolve })
        return send({ revoked: 1 })
      }
      return send({ items: [] })
    })

    await page.goto(origin + '/login')
    await page.getByLabel('Email').fill('fixture@example.test')
    await page.getByLabel('Password', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page).toHaveURL(origin + dashboard)
    const record = () => page.evaluate(key => JSON.parse(sessionStorage.getItem(key) ?? 'null'), storageKey)
    expect(await record()).toMatchObject({ accessToken: access, refreshToken: refresh })

    const popupPromise = page.waitForEvent('popup')
    await page.evaluate(path => { window.open(path) }, settings)
    const popup = await popupPromise
    await expect(popup).toHaveURL(origin + '/login')
    expect(await popup.evaluate(key => sessionStorage.getItem(key), storageKey)).toBeNull()
    await popup.close()

    unavailable = true
    await page.goto(origin + settings)
    await expect(page.getByRole('heading', { name: 'Session check unavailable' })).toBeVisible()
    await expect(page).toHaveURL(origin + settings)
    expect((await record()).refreshToken).toBe(refresh)
    unavailable = false
    await page.getByRole('button', { name: 'Retry session check' }).click()
    await expect(page.getByRole('heading', { name: 'Account settings' })).toBeVisible()

    expired = true
    holdMe = true
    const cdp = await context.newCDPSession(page)
    await cdp.send('Page.reload', { ignoreCache: true })
    await expect(page.getByText('Checking your session…')).toBeVisible()
    await expect(page).toHaveURL(origin + settings)
    await expect.poll(() => Boolean(releaseMe)).toBe(true)
    releaseMe?.()
    await expect(page.getByRole('heading', { name: 'Account settings' })).toBeVisible()
    expect(rotations).toBe(1)
    expect(await record()).toMatchObject({ accessToken: access, refreshToken: refresh })

    const refreshBeforeSwitch = refresh
    await page.getByLabel('Switch role').selectOption('INFLUENCER')
    await expect(page).toHaveURL(origin + '/dashboard/influencer')
    await page.reload()
    await expect(page.getByLabel('Switch role')).toHaveValue('INFLUENCER')
    expect(await record()).toMatchObject({ accessToken: access, refreshToken: refreshBeforeSwitch })
    expect(switches).toBe(1)
    expect(signIns).toBe(1)

    expired = true
    uncertainRefresh = true
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Session check unavailable' })).toBeVisible()
    expect((await record()).refreshToken).toBeNull()
    expect(rotations).toBe(2)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Session check unavailable' })).toBeVisible()
    expect(rotations).toBe(2)
    expired = false
    await page.getByRole('button', { name: 'Retry session check' }).click()
    await expect(page.getByLabel('Switch role')).toHaveValue('INFLUENCER')

    await page.getByRole('link', { name: 'Settings', exact: true }).click()
    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Sign out everywhere' }).click()
    await expect(page.getByText('Signing out…')).toBeVisible()
    expect(await record()).toBeNull()
    await expect.poll(() => Boolean(releaseRevocation)).toBe(true)
    releaseRevocation?.()
    await expect(page).toHaveURL(origin + '/login')
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    expect(await record()).toBeNull()
    expect(await page.evaluate(key => localStorage.getItem(key), storageKey)).toBeNull()
    expect(revocations).toBe(1)
    expect(signIns).toBe(1)

    revocations = 0
    activeRole = 'SUPER_ADMIN'
    access = 'fixture-staff-access'
    refresh = 'fixture-staff-refresh'
    await page.getByLabel('Email').fill('staff@example.test')
    await page.getByLabel('Password', { exact: true }).fill('fixture-password')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
    expect(await record()).toBeNull()
    await page.getByLabel('Authenticator or recovery code').fill('123456')
    await page.getByRole('button', { name: 'Verify', exact: true }).click()
    await expect(page).toHaveURL(origin + '/super-admin')
    expect(await record()).toMatchObject({ accessToken: access, refreshToken: refresh })
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
    expect(signIns).toBe(2)
  } finally {
    await frontend.close()
  }
})
