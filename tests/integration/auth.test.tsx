import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import App from '../../src/app/App'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/query-client'
import { enrollmentHandoff, tokens } from '../../src/api/token-manager'
import { api, publicClient, path, withRoleSwitch } from '../../src/api/client'
import { healthApi, influencerApi, organizationApi } from '../../src/api/endpoints'
import { store } from '../../src/store'
import { clearUser, setSessionPhase } from '../../src/store/auth'
import { apiConfig } from '../../src/config/env'
import { PUBLIC_ROLES } from '../../src/constants/roles'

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

it('holds the requested route while verifying the existing in-memory session and supports retry', async () => {
  let finishCheck!: () => void
  const pending = new Promise<void>(resolve => { finishCheck = resolve })
  let checks = 0
  server.use(http.get(endpoint('/me'), async ({ request }) => {
    expect(request.headers.get('authorization')).toBe('Bearer test-access')
    checks += 1
    if (checks === 1) {
      await pending
      return new HttpResponse(null, { status: 503 })
    }
    return data({ id: 'user-1', activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] })
  }))
  store.dispatch(setSessionPhase('initializing'))
  tokens.set({ accessToken: 'test-access', refreshToken: 'test-refresh' })
  window.history.pushState({}, '', '/dashboard/individual/onboarding')
  render(<StrictMode><AppProviders><App /></AppProviders></StrictMode>)
  expect(screen.getByText('Checking your session…')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/dashboard/individual/onboarding')
  await waitFor(() => expect(checks).toBe(1))
  finishCheck()
  await screen.findByRole('heading', { name: 'Session check unavailable' })
  expect(tokens.getAccess()).toBe('test-access')
  server.use(http.get(endpoint('/onboarding'), () => data([])))
  await userEvent.click(screen.getByRole('button', { name: 'Retry session check' }))
  await waitFor(() => expect(store.getState().auth.phase).toBe('authenticated'))
  expect(checks).toBe(2)
  expect(window.location.pathname).toBe('/dashboard/individual/onboarding')
})

it('coalesces overlapping login submits before the form can disable itself', async () => {
  let finishLogin!: () => void
  const pending = new Promise<void>(resolve => { finishLogin = resolve })
  let logins = 0
  server.use(http.post(endpoint('/auth/login'), async () => {
    logins += 1
    await pending
    return data({ accessToken: 'test-access', refreshToken: 'test-refresh' })
  }))
  window.history.pushState({}, '', '/login')
  render(<StrictMode><AppProviders><App /></AppProviders></StrictMode>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'test@example.test')
  await user.type(screen.getByLabelText('Password'), 'valid-password')
  const form = screen.getByRole('button', { name: 'Sign in' }).closest('form')!
  fireEvent.submit(form)
  fireEvent.submit(form)
  await waitFor(() => expect(logins).toBe(1))
  finishLogin()
  await waitFor(() => expect(store.getState().auth.phase).toBe('authenticated'))
  expect(logins).toBe(1)
})

it('blocks protected content and never repeats an ambiguously completed refresh', async () => {
  await signIn()
  await waitFor(() => expect(store.getState().auth.phase).toBe('authenticated'))
  let attempts = 0
  server.use(
    http.get(endpoint('/me'), () => unauthorized()),
    http.post(endpoint('/auth/refresh'), () => {
      attempts += 1
      return new HttpResponse(null, { status: 503 })
    }),
  )
  await act(async () => {
    await expect(api.get(path('/me'))).rejects.toMatchObject({ code: 'SESSION_REFRESH_UNCERTAIN' })
  })
  await screen.findByRole('heading', { name: 'Session check unavailable' })
  await userEvent.click(screen.getByRole('button', { name: 'Retry session check' }))
  expect(await screen.findByRole('heading', { name: 'Session check unavailable' })).toBeInTheDocument()
  expect(attempts).toBe(1)
  expect(tokens.getRefresh()).toBe('test-refresh')
  expect(window.location.pathname).toBe('/dashboard/individual')
})

it('hides protected data immediately and reports an unconfirmed server logout', async () => {
  const user = await signIn()
  await waitFor(() => expect(store.getState().auth.phase).toBe('authenticated'))
  let finishLogout!: () => void
  const pending = new Promise<void>(resolve => { finishLogout = resolve })
  let logouts = 0
  server.use(http.post(endpoint('/auth/logout'), async ({ request }) => {
    logouts += 1
    expect(request.headers.get('authorization')).toBe('Bearer test-access')
    await pending
    return HttpResponse.error()
  }))
  queryClient.setQueryData(['organizations', 'INDIVIDUAL'], ['private fixture'])
  queryClient.setQueryData(['public-roles'], ['INDIVIDUAL'])
  await user.click(await screen.findByRole('button', { name: 'Sign out' }))
  expect(await screen.findByText('Signing out…')).toBeInTheDocument()
  expect(queryClient.getQueryData(['organizations', 'INDIVIDUAL'])).toBeUndefined()
  expect(queryClient.getQueryData(['public-roles'])).toEqual(['INDIVIDUAL'])
  finishLogout()
  await screen.findByRole('heading', { name: 'Welcome back' })
  expect(await screen.findByText('You were signed out here. Server revocation could not be confirmed.')).toBeInTheDocument()
  expect(logouts).toBe(1)
  expect(tokens.getAccess()).toBeNull()
  expect(tokens.getRefresh()).toBeNull()
})

it('logs in, fetches /me, then opens the assigned role dashboard', async () => {
  window.history.pushState({}, '', '/login')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'test@example.test')
  const password = screen.getByLabelText('Password', { exact: true })
  await user.type(password, 'valid-password')
  await user.click(screen.getByRole('button', { name: 'Show password' }))
  expect(password).toHaveValue('valid-password')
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

it('waits for an in-flight refresh before starting a role switch', async () => {
  let started = false
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  const switchAction = vi.fn(() => {
    expect(tokens.getAccess()).toBe('rotated-access')
    expect(tokens.getRefresh()).toBe('rotated-refresh')
    return Promise.resolve()
  })
  server.use(
    http.get(endpoint('/me'), ({ request }) => request.headers.get('Authorization') === 'Bearer rotated-access'
      ? data({ activeRole: 'INDIVIDUAL' }) : unauthorized()),
    http.post(endpoint('/auth/refresh'), async () => {
      started = true
      await pending
      return data({ accessToken: 'rotated-access', refreshToken: 'rotated-refresh' })
    }),
  )
  tokens.set({ accessToken: 'expired', refreshToken: 'old-refresh' })
  const read = api.get(path('/me'))
  await vi.waitFor(() => expect(started).toBe(true))
  const switching = withRoleSwitch(switchAction)
  expect(switchAction).not.toHaveBeenCalled()
  release()
  await Promise.all([read, switching])
  expect(switchAction).toHaveBeenCalledTimes(1)
})

it('surfaces a rate limit with its request ID without automatically retrying', async () => {
  const handler = vi.fn(() => HttpResponse.json({ error: 'RATE_LIMITED' }, {
    status: 429, headers: { 'X-Request-Id': 'fixture-rate-limit' },
  }))
  server.use(http.get(endpoint('/categories'), handler))
  await expect(queryClient.fetchQuery({
    queryKey: ['rate-limited-categories'],
    queryFn: () => publicClient.get(path('/categories')),
    retryDelay: 0,
  })).rejects.toMatchObject({ status: 429, requestId: 'fixture-rate-limit', message: 'Too many requests. Try again later.' })
  expect(handler).toHaveBeenCalledTimes(1)
})

it('uses documented Influencer and organization routes and request shapes', async () => {
  const id = '203765e9-e6e0-44f0-9816-d91e8178b3cf'
  const profile = '/influencers/me'
  const organization = `/organizations/${id}`
  const price = { title: 'Short video', priceMinor: '250000', currency: 'INR' as const }
  const slot = { startAt: '2030-10-01T09:00:00+05:30', endAt: '2030-10-01T10:00:00+05:30', available: true }
  const portfolioItem = { title: 'Example reel', contentUrl: 'https://example.test/reel', public: true }
  const newOrganization = { name: 'Example Brand', slug: 'example-brand', type: 'BRAND' as const }
  const cases = [
    { method: 'POST', suffix: profile, body: { creatorName: 'Creator' }, call: () => influencerApi.create('Creator'), status: 201 },
    { method: 'GET', suffix: profile, call: influencerApi.get },
    { method: 'PATCH', suffix: profile, body: { profileVisibility: 'PUBLIC' }, call: () => influencerApi.update({ profileVisibility: 'PUBLIC' }) },
    { method: 'GET', suffix: `${profile}/categories`, call: influencerApi.categories },
    { method: 'PUT', suffix: `${profile}/categories`, body: { categoryIds: [id] }, call: () => influencerApi.setCategories([id]) },
    { method: 'GET', suffix: `${profile}/languages`, call: influencerApi.languages },
    { method: 'PUT', suffix: `${profile}/languages`, body: { languageCodes: ['en', 'hi'] }, call: () => influencerApi.setLanguages(['en', 'hi']) },
    { method: 'GET', suffix: `${profile}/pricing`, call: influencerApi.pricing },
    { method: 'PUT', suffix: `${profile}/pricing`, body: price, call: () => influencerApi.setPricing(price) },
    { method: 'GET', suffix: `${profile}/availability`, call: influencerApi.availability },
    { method: 'PUT', suffix: `${profile}/availability`, body: slot, call: () => influencerApi.setAvailability(slot), status: 201 },
    { method: 'GET', suffix: `${profile}/dashboard`, call: influencerApi.dashboard },
    { method: 'GET', suffix: `${profile}/portfolio`, call: influencerApi.portfolio },
    { method: 'POST', suffix: `${profile}/portfolio`, body: portfolioItem, call: () => influencerApi.addPortfolio(portfolioItem), status: 201 },
    { method: 'PATCH', suffix: `${profile}/portfolio/${id}`, body: { public: false }, call: () => influencerApi.editPortfolio(id, { public: false }) },
    { method: 'DELETE', suffix: `${profile}/portfolio/${id}`, call: () => influencerApi.deletePortfolio(id), status: 204 },
    { method: 'GET', suffix: `/influencers/${id}`, call: () => influencerApi.publicProfile(id), public: true },
    { method: 'GET', suffix: `/influencers/${id}/portfolio`, call: () => influencerApi.publicPortfolio(id), public: true },
    { method: 'POST', suffix: '/organizations', body: newOrganization, call: () => organizationApi.create(newOrganization), status: 201 },
    { method: 'GET', suffix: '/organizations', call: organizationApi.list },
    { method: 'GET', suffix: organization, call: () => organizationApi.get(id) },
    { method: 'PATCH', suffix: organization, body: { name: 'Renamed' }, call: () => organizationApi.update(id, 'Renamed') },
    { method: 'GET', suffix: `${organization}/members`, call: () => organizationApi.members(id) },
    { method: 'POST', suffix: `${organization}/ownership-transfers`, body: { recipientId: id }, call: () => organizationApi.transfer(id, id), status: 201 },
    { method: 'POST', suffix: `${organization}/ownership-transfers/${id}/accept`, call: () => organizationApi.acceptTransfer(id, id) },
  ]
  tokens.set({ accessToken: 'marketplace-fixture' })
  let requestIndex = 0
  server.use(http.all('*', async ({ request }) => {
    const expected = cases[requestIndex++]
    if (!expected) return new HttpResponse(null, { status: 500 })
    expect(request.method).toBe(expected.method)
    expect(request.url).toBe(endpoint(expected.suffix))
    expect(request.headers.get('Authorization')).toBe(expected.public ? null : 'Bearer marketplace-fixture')
    if (expected.body) {
      expect(request.headers.get('Content-Type')).toContain('application/json')
      expect(await request.json()).toEqual(expected.body)
    }
    return expected.status === 204 ? new HttpResponse(null, { status: 204 }) : HttpResponse.json({ data: { id } }, { status: expected.status })
  }))
  for (const operation of cases) {
    await expect(operation.call()).resolves.toEqual(operation.status === 204 ? undefined : { id })
  }
  expect(requestIndex).toBe(cases.length)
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
  expect(await screen.findByRole('radio', { name: 'INDIVIDUAL' })).not.toBeChecked()
  expect(screen.queryByRole('radio', { name: 'SUPER ADMIN' })).toBeNull()
  expect(screen.queryByRole('checkbox')).toBeNull()
  await user.type(screen.getByLabelText('Display name'), 'Registration Fixture')
  await user.type(screen.getByLabelText('Email'), 'register@example.test')
  const password = screen.getByLabelText('Password', { exact: true })
  await user.type(password, 'too-short')
  await user.click(screen.getByRole('radio', { name: 'INDIVIDUAL' }))
  await user.click(screen.getByRole('button', { name: 'Show password' }))
  expect(password).toHaveAttribute('type', 'text')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByText('Use at least 12 characters.')).toBeInTheDocument()
  expect(submissions).toEqual([])
  await user.clear(password)
  await user.type(password, 'isolated-registration-password')
  await user.click(screen.getByRole('button', { name: 'Hide password' }))
  expect(password).toHaveAttribute('type', 'password')
  expect(password).toHaveValue('isolated-registration-password')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(await screen.findByText(/Registration submitted/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/login')
  expect(submissions).toEqual([{
    displayName: 'Registration Fixture', email: 'register@example.test', password: 'isolated-registration-password', roles: ['INDIVIDUAL'],
  }])
  expect(tokens.getAccess()).toBeNull()
}, 20_000)

it('lets signup select one role or submit the combined six-role choice', async () => {
  const submissions: unknown[] = []
  server.use(
    http.get(endpoint('/roles/public'), () => data({ items: PUBLIC_ROLES.map(code => ({ code })) })),
    http.post(endpoint('/auth/register'), async ({ request }) => {
      submissions.push(await request.json())
      return HttpResponse.json({ data: {} }, { status: 201 })
    }),
  )
  window.history.pushState({}, '', '/register?role=BRAND')
  render(<AppProviders><App /></AppProviders>)
  const user = userEvent.setup()
  const brand = await screen.findByRole('radio', { name: 'BRAND' })
  const individual = screen.getByRole('radio', { name: 'INDIVIDUAL' })
  const combined = screen.getByRole('checkbox', {
    name: 'Brand, Brand Manager, Influencer, Influencer Manager, Company, Individual',
  })

  expect(brand).toBeChecked()
  await user.click(individual)
  expect(brand).not.toBeChecked()
  expect(individual).toBeChecked()
  await user.click(combined)
  expect(individual).not.toBeChecked()
  expect(combined).toBeChecked()
  await user.click(brand)
  expect(combined).not.toBeChecked()
  await user.click(combined)
  await user.click(combined)
  expect(combined).not.toBeChecked()
  expect(brand).not.toBeChecked()
  await user.click(combined)

  await user.type(screen.getByLabelText('Display name'), 'Registration Fixture')
  await user.type(screen.getByLabelText('Email'), 'combined@example.test')
  await user.type(screen.getByLabelText('Password', { exact: true }), 'isolated-registration-password')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  await screen.findByRole('heading', { name: 'Welcome back' })
  expect(submissions).toEqual([expect.objectContaining({ roles: [...PUBLIC_ROLES] })])
}, 20_000)

it.each([
  { role: 'SUPER_ADMIN', route: '/super-admin', title: 'Platform control center', enroll: true },
  { role: 'ADMIN', route: '/admin', title: 'Operations workspace', enroll: true },
  { role: 'TEAM_MANAGER', route: '/admin', title: 'Team operations', enroll: true },
  { role: 'TEAM_MEMBER', route: '/team-member', title: 'My work', enroll: true },
  { role: 'TEAM_MANAGER', route: '/admin', title: 'Team operations', enroll: false },
  { role: 'TEAM_MEMBER', route: '/team-member', title: 'My work', enroll: false },
])('routes $role only after completing MFA (enrollment=$enroll)', async ({ role, route, title, enroll }) => {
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
    expect(tokens.getAccess()).toBeNull()
    const continueButton = screen.getByRole('button', { name: 'Continue to Dashboard' })
    expect(continueButton).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Download Recovery Codes' })).toBeVisible()
    await user.click(screen.getByRole('checkbox', { name: 'I have securely saved my recovery codes.' }))
    await user.click(continueButton)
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
      return body.role === 'INFLUENCER' ? data({ accessToken: 'switched-access', refreshToken: 'unexpected-refresh' })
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
  await screen.findByRole('heading', { name: 'Display name' })
  expect(screen.getByText('Test User', { selector: 'p' })).toBeInTheDocument()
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
