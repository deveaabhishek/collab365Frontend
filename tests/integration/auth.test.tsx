import { afterAll, afterEach, beforeAll, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import App from '../../src/app/App'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/query-client'
import { tokens } from '../../src/api/token-manager'
import { api, publicClient, path } from '../../src/api/client'
import { store } from '../../src/store'
import { clearUser } from '../../src/store/auth'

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
)

beforeAll(() => { api.defaults.adapter = 'fetch'; publicClient.defaults.adapter = 'fetch'; server.listen() })
afterEach(() => { cleanup(); server.resetHandlers(); queryClient.clear(); tokens.clear(); store.dispatch(clearUser()) })
afterAll(() => server.close())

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
