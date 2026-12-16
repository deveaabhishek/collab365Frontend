import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import App from '../../src/app/App'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/query-client'
import { enrollmentHandoff, tokens } from '../../src/api/token-manager'
import { api, publicClient, path } from '../../src/api/client'
import { healthApi, organizationApi } from '../../src/api/endpoints'
import { store } from '../../src/store'
import { clearUser } from '../../src/store/auth'
import { apiConfig } from '../../src/config/env'

const endpoint = (suffix: string) => apiConfig.baseUrl + path(suffix)
const data = (value: unknown) => HttpResponse.json({ data: value })
const unauthorized = () => HttpResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
const unexpectedRequests: string[] = []

const server = setupServer(
  http.post('http://127.0.0.1:3000/api/v1/auth/login', async ({ request }) => {
    const body = await request.json() as { email?: string; password?: string }
    if (body.email !== 'test@example.test' || body.password !== 'valid-password') return HttpResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 })
    return HttpResponse.json({ data: { accessToken: 'test-access', refreshToken: 'test-refresh' } })
  }),
  http.get('http://127.0.0.1:3000/api/v1/me', ({ request }) => request.headers.get('authorization') === 'Bearer test-access'
    ? HttpResponse.json({ data: { id: 'user-1', email: 'test@example.test', displayName: 'Test User', activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] } })
    : HttpResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })),
  http.get('http://127.0.0.1:3000/api/v1/individuals/me/dashboard', () => HttpResponse.json({ data: {} })),
  http.get('http://127.0.0.1:3000/api/v1/onboarding/progress', () => HttpResponse.json({ data: [] })),
  http.get(endpoint('/influencers/me/dashboard'), () => data({})),
  http.get(endpoint('/notifications/unread-count'), () => data({ count: 0 })),
  http.get(apiConfig.baseUrl + '/health/ready', () => HttpResponse.json({ status: 'ok' })),
  http.get(endpoint('/sessions/current'), () => data({ id: 'current-session' })),
  http.get(endpoint('/roles/me'), () => data({ roles: [] })),
  http.get(endpoint('/roles/active'), () => data({})),
  http.get(endpoint('/auth/mfa/status'), () => data({ status: 'ENROLLED' })),
  http.get(endpoint('/privacy/preferences'), () => data({})),
  http.get(endpoint('/privacy/consents'), () => data([])),
  http.all('*', ({ request }) => {
    unexpectedRequests.push(`${request.method} ${new URL(request.url).pathname}`)
    return new HttpResponse(null, { status: 500 })
  }),
)

beforeAll(() => { api.defaults.adapter = 'fetch'; publicClient.defaults.adapter = 'fetch'; server.listen() })
afterEach(() => {
  cleanup()
  server.resetHandlers()
  queryClient.clear()
  tokens.clear()
  store.dispatch(clearUser())
  vi.restoreAllMocks()
  expect(unexpectedRequests.splice(0)).toEqual([])
})
afterAll(() => server.close())

async function signIn() {
  window.history.pushState({}, '', '/login')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'test@example.test')
  await user.type(screen.getByLabelText('Password'), 'valid-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  return user
}

it('logs in, fetches /me, then opens the assigned role dashboard', async () => {
  window.history.pushState({}, '', '/login')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'test@example.test')
  await user.type(screen.getByLabelText('Password'), 'valid-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { name: 'Welcome, Test User' }, { timeout: 10_000 })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/dashboard/individual')
  expect(tokens.getRefresh()).toBe('test-refresh')
}, 20_000)

it('coordinates concurrent 401 responses through one rotating refresh', async () => {
  let refreshCalls = 0
  server.use(
    http.post('http://127.0.0.1:3000/api/v1/auth/refresh', () => {
      refreshCalls += 1
      return HttpResponse.json({ data: { accessToken: 'new-access', refreshToken: 'new-refresh' } })
    }),
    http.get('http://127.0.0.1:3000/api/v1/me', ({ request }) => request.headers.get('authorization') === 'Bearer new-access'
      ? HttpResponse.json({ data: { activeRole: 'INDIVIDUAL' } })
      : HttpResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })),
  )
  tokens.set({ accessToken: 'expired', refreshToken: 'old-refresh' })
  const responses = await Promise.all([api.get(path('/me')), api.get(path('/me'))])
  expect(responses).toHaveLength(2)
  expect(refreshCalls).toBe(1)
  expect(tokens.getRefresh()).toBe('new-refresh')
})

it('refreshes an expired context without automatically replaying a mutation', async () => {
  let writes = 0
  server.use(
    http.post('http://127.0.0.1:3000/api/v1/auth/refresh', () =>
      HttpResponse.json({ data: { accessToken: 'replacement', refreshToken: 'rotated' } })),
    http.patch('http://127.0.0.1:3000/api/v1/individuals/me', () => {
      writes += 1
      return HttpResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 })
    }),
  )
  tokens.set({ accessToken: 'expired', refreshToken: 'old-refresh' })
  await expect(api.patch(path('/individuals/me'), { biography: 'Retain this value' }))
    .rejects.toMatchObject({ code: 'SESSION_REFRESHED_RETRY' })
  expect(writes).toBe(1)
  expect(tokens.getRefresh()).toBe('rotated')
})

it('does not restore credentials when refresh finishes after sign-out', async () => {
  let finishRefresh = () => {}
  let notifyStarted = () => {}
  const started = new Promise<void>(resolve => { notifyStarted = resolve })
  const released = new Promise<void>(resolve => { finishRefresh = resolve })
  server.use(
    http.post('http://127.0.0.1:3000/api/v1/auth/refresh', async () => {
      notifyStarted()
      await released
      return HttpResponse.json({ data: { accessToken: 'late', refreshToken: 'late-refresh' } })
    }),
  )
  tokens.set({ accessToken: 'expired', refreshToken: 'old-refresh' })
  const response = api.get(path('/me')).catch(error => error)
  await started
  tokens.clear()
  finishRefresh()
  expect(await response).toMatchObject({ code: 'ERR_CANCELED' })
  expect(tokens.getAccess()).toBeNull()
  expect(tokens.getRefresh()).toBeNull()
})

it('rejects an HTML rewrite presented as a successful health response', async () => {
  server.use(http.get('http://127.0.0.1:3000/health/ready', () => HttpResponse.html('<html>SPA fallback</html>')))
  await expect(healthApi.ready()).rejects.toThrow('unexpected health response')
})

it('resumes factor enrollment from memory without writing a challenge to browser history', async () => {
  window.history.pushState({}, '', '/login')
  enrollmentHandoff.set({ next: 'MFA_ENROLLMENT_REQUIRED', challengeToken: 'one-use-fixture' })
  render(<AppProviders><App /></AppProviders>)
  expect(await screen.findByRole('heading', { name: 'Verify your identity' })).toBeInTheDocument()
  expect(enrollmentHandoff.read()).toBeNull()
  expect(JSON.stringify(window.history.state)).not.toContain('one-use-fixture')
  expect(tokens.getAccess()).toBeNull()
})

it('keeps a staff MFA challenge outside the authenticated Super Admin route', async () => {
  let meCalls = 0
  server.use(
    http.post('http://127.0.0.1:3000/api/v1/auth/login', () => HttpResponse.json({ data: { next: 'MFA_ENROLLMENT_REQUIRED', challengeToken: 'challenge-only' } })),
    http.get('http://127.0.0.1:3000/api/v1/me', () => { meCalls += 1; return HttpResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 }) }),
  )
  window.history.pushState({}, '', '/login')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'staff@example.test')
  await user.type(screen.getByLabelText('Password'), 'valid-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { name: 'Verify your identity' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/login')
  expect(tokens.getAccess()).toBeNull()
  expect(meCalls).toBe(0)
}, 20_000)

it('submits public registration using only documented public roles without establishing a session', async () => {
  const submissions: unknown[] = []
  server.use(
    http.get(endpoint('/roles/public'), () => data({ items: [{ code: 'INDIVIDUAL' }, { code: 'SUPER_ADMIN' }] })),
    http.post(endpoint('/auth/register'), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBeNull()
      submissions.push(await request.json())
      return HttpResponse.json({ data: {} }, { status: 201 })
    }),
  )
  window.history.pushState({}, '', '/register?role=SUPER_ADMIN')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  expect(await screen.findByRole('checkbox', { name: 'INDIVIDUAL' })).not.toBeChecked()
  expect(screen.queryByRole('checkbox', { name: 'SUPER ADMIN' })).toBeNull()
  await user.type(screen.getByLabelText('Display name'), 'Registration Fixture')
  await user.type(screen.getByLabelText('Email'), 'register@example.test')
  await user.type(screen.getByLabelText('Password'), 'isolated-registration-password')
  await user.click(screen.getByRole('checkbox', { name: 'INDIVIDUAL' }))
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByText(/Registration submitted/)).toBeInTheDocument()
  expect(submissions).toEqual([{
    displayName: 'Registration Fixture', email: 'register@example.test', password: 'isolated-registration-password', roles: ['INDIVIDUAL'],
  }])
  expect(tokens.getAccess()).toBeNull()
}, 20_000)

it.each([
  { role: 'SUPER_ADMIN', route: '/staff/super-admin', title: 'Platform control center', enroll: true },
  { role: 'ADMIN', route: '/staff/admin', title: 'Operations workspace', enroll: false },
  { role: 'TEAM_MANAGER', route: '/staff/team-manager', title: 'Team operations', enroll: false },
  { role: 'TEAM_MEMBER', route: '/staff/team-member', title: 'My work', enroll: false },
])('routes $role only after completing the isolated MFA exchange', async ({ role, route, title, enroll }) => {
  const challengeToken = 'isolated-challenge'
  const codeRequests: unknown[] = []
  let userReads = 0
  server.use(
    http.post(endpoint('/auth/login'), () => data({ next: enroll ? 'MFA_ENROLLMENT_REQUIRED' : 'MFA_CHALLENGE_REQUIRED', challengeToken })),
    http.post(endpoint('/auth/mfa/enrollment/start'), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBeNull()
      expect(await request.json()).toEqual({ challengeToken })
      return data({ provisioningUri: 'otpauth://totp/Fixture?secret=TESTFIXTUREONLY' })
    }),
    http.post(endpoint(enroll ? '/auth/mfa/enrollment/confirm' : '/auth/mfa/challenge/verify'), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBeNull()
      const body = await request.json() as { code: string }
      codeRequests.push(body)
      if (body.code !== '123456') return HttpResponse.json({ error: 'INVALID_CODE' }, { status: 400 })
      return data({ accessToken: 'mfa-access', refreshToken: 'mfa-refresh', ...(enroll ? { recoveryCodes: ['fixture-recovery'] } : {}) })
    }),
    http.get(endpoint('/me'), ({ request }) => {
      userReads += 1
      return request.headers.get('Authorization') === 'Bearer mfa-access'
        ? data({ id: 'staff-fixture', activeRole: role, roles: [role] })
        : unauthorized()
    }),
  )
  const user = await signIn()
  await screen.findByRole('heading', { name: 'Verify your identity' })
  if (enroll) {
    expect(screen.getByRole('button', { name: 'Verify' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Start enrollment' }))
    await screen.findByRole('img', { name: 'Authenticator enrollment QR code' })
  }
  const input = screen.getByLabelText('Authenticator or recovery code')
  await user.type(input, '000000')
  await user.click(screen.getByRole('button', { name: 'Verify' }))
  await waitFor(() => {
    expect(codeRequests).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Verify' })).toBeEnabled()
  })
  await screen.findAllByText('Please check your information.')
  expect(userReads).toBe(0)
  expect(tokens.getAccess()).toBeNull()
  await user.clear(input)
  await user.type(input, '123456')
  await user.click(screen.getByRole('button', { name: 'Verify' }))
  if (enroll) {
    await screen.findByRole('heading', { name: 'Save your recovery codes' })
    expect(userReads).toBe(0)
    await user.click(screen.getByRole('button', { name: 'I have saved them' }))
  }
  await screen.findByRole('heading', { name: title }, { timeout: 10_000 })
  expect(window.location.pathname).toBe(route)
  expect(userReads).toBe(1)
  expect(codeRequests).toEqual([{ challengeToken, code: '000000' }, { challengeToken, code: '123456' }])
}, 20_000)

it('keeps a denied role switch in the current workspace and routes after a server-confirmed switch', async () => {
  const roles = ['INDIVIDUAL', 'INFLUENCER', 'BRAND']
  const switches: unknown[] = []
  let logoutBearer: string | null = null
  server.use(
    http.get(endpoint('/me'), ({ request }) => {
      const token = request.headers.get('Authorization')
      if (token === 'Bearer test-access') return data({ displayName: 'Switch Fixture', activeRole: 'INDIVIDUAL', roles })
      if (token === 'Bearer switched-access') return data({ displayName: 'Switch Fixture', activeRole: 'INFLUENCER', roles })
      return unauthorized()
    }),
    http.post(endpoint('/auth/switch-role'), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer test-access')
      const body = await request.json() as { role: string }
      switches.push(body)
      return body.role === 'INFLUENCER' ? data({ accessToken: 'switched-access' })
        : HttpResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
    }),
    http.post(endpoint('/auth/logout'), ({ request }) => {
      logoutBearer = request.headers.get('Authorization')
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const user = await signIn()
  const rolePicker = await screen.findByLabelText('Switch role')
  await user.selectOptions(rolePicker, 'BRAND')
  await screen.findByText('You do not have permission for this action.')
  expect(window.location.pathname).toBe('/dashboard/individual')
  expect(tokens.getAccess()).toBe('test-access')
  await user.selectOptions(rolePicker, 'INFLUENCER')
  await waitFor(() => expect(window.location.pathname).toBe('/dashboard/influencer'))
  expect(tokens.getAccess()).toBe('switched-access')
  expect(tokens.getRefresh()).toBe('test-refresh')
  expect(switches).toEqual([{ role: 'BRAND' }, { role: 'INFLUENCER' }])
  await user.click(await screen.findByRole('button', { name: 'Sign out' }))
  await screen.findByRole('heading', { name: 'Welcome back' })
  expect(logoutBearer).toBe('Bearer switched-access')
  expect(tokens.getAccess()).toBeNull()
  expect(tokens.getRefresh()).toBeNull()
}, 20_000)

it('keeps the current session on a denied revocation and clears it only after its revocation succeeds', async () => {
  const revoked: string[] = []
  let allowRemote = false
  let denied = 0
  server.use(
    http.get(endpoint('/sessions'), () => data({ items: [
      { id: 'current-session', deviceName: 'This device' },
      ...(!revoked.includes('remote-session') ? [{ id: 'remote-session', deviceName: 'Other device' }] : []),
    ] })),
    http.get(endpoint('/sessions/remote-session'), () => data({ activeRole: 'INDIVIDUAL' })),
    http.delete(endpoint('/sessions/:id'), ({ request, params }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer test-access')
      if (params.id === 'remote-session' && !allowRemote) {
        denied += 1
        return HttpResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
      }
      revoked.push(String(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  const user = await signIn()
  await user.click(await screen.findByRole('link', { name: 'Settings' }))
  const remote = (await screen.findByText('Other device')).closest('li')
  const current = (await screen.findByText('This device')).closest('li')
  if (!remote || !current) throw new Error('Session fixture entries are missing.')
  await user.click(within(remote).getByRole('button', { name: 'Details' }))
  await screen.findByText('Role: INDIVIDUAL')
  await user.click(within(remote).getByRole('button', { name: 'Revoke' }))
  await waitFor(() => {
    expect(denied).toBe(1)
    expect(within(remote).getByRole('button', { name: 'Revoke' })).toBeEnabled()
  })
  await screen.findAllByText('You do not have permission for this action.')
  expect(screen.getByText('Other device')).toBeInTheDocument()
  expect(tokens.getAccess()).toBe('test-access')
  allowRemote = true
  await user.click(within(remote).getByRole('button', { name: 'Revoke' }))
  await waitFor(() => expect(screen.queryByText('Other device')).toBeNull())
  expect(screen.queryByText('Role: INDIVIDUAL')).toBeNull()
  expect(tokens.getAccess()).toBe('test-access')
  await user.click(within(current).getByRole('button', { name: 'Revoke' }))
  await screen.findByRole('heading', { name: 'Welcome back' })
  expect(revoked).toEqual(['remote-session', 'current-session'])
  expect(tokens.getAccess()).toBeNull()
}, 20_000)

it('uses only the organization membership invitation contract and surfaces unavailable delivery', async () => {
  const organizationId = '78d44542-6a2e-40a5-8a97-205a020174f0'
  const invitationId = '6661c8bb-6274-46b0-b686-8f61b92e5cb2'
  const invitations = `/organizations/${organizationId}/invitations`
  const received: unknown[] = []
  server.use(
    http.post(endpoint(invitations), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer member-fixture')
      received.push(await request.json())
      return HttpResponse.json({ error: 'DELIVERY_UNAVAILABLE' }, { status: 503 })
    }),
    http.post(endpoint('/organizations/invitations/accept'), async ({ request }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer member-fixture')
      expect(new URL(request.url).search).toBe('')
      received.push(await request.json())
      return data({})
    }),
    http.delete(endpoint(`${invitations}/${invitationId}`), ({ request }) => {
      expect(request.headers.get('Authorization')).toBe('Bearer member-fixture')
      received.push(request.method)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  tokens.set({ accessToken: 'member-fixture' })
  await expect(organizationApi.invite(organizationId, 'member@example.test', 'VIEWER'))
    .rejects.toMatchObject({ code: 'DELIVERY_UNAVAILABLE', status: 503 })
  await organizationApi.acceptInvitation('isolated-membership-invitation')
  await organizationApi.revokeInvitation(organizationId, invitationId)
  expect(received).toEqual([
    { email: 'member@example.test', role: 'VIEWER' },
    { token: 'isolated-membership-invitation' },
    'DELETE',
  ])
  expect(tokens.getAccess()).toBe('member-fixture')
})
