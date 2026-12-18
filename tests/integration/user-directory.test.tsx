import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import { api, publicClient } from '../../src/api/client'
import { tokens } from '../../src/api/token-manager'
import App from '../../src/app/App'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/query-client'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'
import { PUBLIC_ROLES } from '../../src/constants/roles'
import { cancelUserDirectoryRequests, userDirectoryOptions } from '../../src/features/user-directory/directory-queries'

const config = vi.hoisted(() => ({
  baseUrl: 'https://directory.example.test',
  apiVersion: '/api/v1',
  timeoutMs: 15000,
  withCredentials: false,
}))

vi.mock('../../src/config/env', () => ({ apiConfig: config }))

const defaultPrivateAdapter = api.defaults.adapter
const defaultPublicAdapter = publicClient.defaults.adapter

afterEach(() => {
  cleanup()
  cancelUserDirectoryRequests(queryClient)
  queryClient.clear()
  tokens.clear()
  store.dispatch(clearUser())
  api.defaults.adapter = defaultPrivateAdapter
  publicClient.defaults.adapter = defaultPublicAdapter
  vi.restoreAllMocks()
})

it.each([['ADMIN', '/admin'], ['SUPER_ADMIN', '/super-admin']] as const)(
  'checks directory access as %s only after completing MFA', async (role, route) => {
    const directoryRequests: unknown[] = []
    publicClient.defaults.adapter = async request => {
      expect(request.headers.get('Authorization')).toBeUndefined()
      const data = request.url === '/api/v1/auth/login'
        ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'fixture-challenge' }
        : { accessToken: 'fixture-access', refreshToken: 'fixture-refresh' }
      if (request.url !== '/api/v1/auth/login') {
        expect(request.url).toBe('/api/v1/auth/mfa/challenge/verify')
        expect(JSON.parse(request.data)).toEqual({ challengeToken: 'fixture-challenge', code: '123456' })
      }
      return { config: request, data: { data }, status: 200, statusText: 'OK', headers: {} }
    }
    let directoryStatus = 503
    api.defaults.adapter = async request => {
      expect(request.headers.get('Authorization')).toBe('Bearer fixture-access')
      if (request.url === '/api/v1/admin/users') {
        expect(request.baseURL).toBe(config.baseUrl)
        expect(request.signal).toBeDefined()
        directoryRequests.push(Object.fromEntries(request.params))
        if (directoryStatus !== 200) throw new AxiosError('Fixture directory failure', 'ERR_BAD_RESPONSE', request, undefined, {
          config: request, data: {}, status: directoryStatus, statusText: String(directoryStatus), headers: { 'x-request-id': 'directory-fixture' },
        })
        return { config: request, data: { data: { items: [{ id: 'user-fixture', email: 'user@example.test', displayName: 'Fixture User', accountType: 'PUBLIC', status: 'ACTIVE', roles: ['INDIVIDUAL'], emailVerified: false, createdAt: '2026-12-17T10:00:00.000Z' }], page: 1, size: 20, total: 1, hasMore: false } }, status: 200, statusText: 'OK', headers: {} }
      }
      const data = request.url === '/api/v1/me' ? { id: 'staff-fixture', activeRole: role, roles: [role] } : {}
      return { config: request, data: { data }, status: 200, statusText: 'OK', headers: {} }
    }

    window.history.pushState({}, '', '/login')
    render(<AppProviders><App /></AppProviders>)
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'staff@example.test')
    await user.type(screen.getByLabelText('Password', { exact: true }), 'fixture-password')
    await user.click(screen.getByRole('button', { name: /^Sign in$/ }))
    await screen.findByRole('heading', { name: 'Verify your identity' })
    expect(tokens.getAccess()).toBeNull()
    expect(directoryRequests).toEqual([])
    await user.type(screen.getByLabelText('Authenticator or recovery code'), '123456')
    await user.click(screen.getByRole('button', { name: /^Verify$/ }))
    await screen.findByRole('heading', { name: role === 'ADMIN' ? 'Operations workspace' : 'Platform control center' })
    expect(tokens.getAccess()).toBe('fixture-access')
    await user.click(await screen.findByRole('button', { name: 'User Management' }))
    await user.click(await screen.findByRole('link', { name: /all users/i }))
    expect(window.location.pathname).toBe(`${route}/modules/users`)

    await screen.findByText('The service is temporarily unavailable.')
    expect(screen.getByText('Request ID directory-fixture')).toBeInTheDocument()
    expect(directoryRequests.length).toBeGreaterThan(0)
    expect(directoryRequests.every(params => JSON.stringify(params) === JSON.stringify({ page: '1', size: '20' }))).toBe(true)

    directoryStatus = 200
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByText('Fixture User')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText('user@example.test')).toBeInTheDocument()

    directoryStatus = 403
    await user.selectOptions(screen.getByLabelText('Account type'), 'PUBLIC')
    await screen.findByText('You do not have permission to view this directory.')
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
    expect(directoryRequests.at(-1)).toEqual({ page: '1', size: '20', accountType: 'PUBLIC' })
  }, 20_000,
)

const categoryCases = [
  ['influencers', 'INFLUENCER'], ['influencer-managers', 'INFLUENCER_MANAGER'],
  ['brands', 'BRAND'], ['brand-managers', 'BRAND_MANAGER'], ['companies', 'COMPANY'],
  ['individuals', 'INDIVIDUAL'], ['administrators', 'ADMIN'],
  ['team-managers', 'TEAM_MANAGER'], ['team-members', 'TEAM_MEMBER'],
] as const

const multiRoleAccount = {
  id: 'fixture-multi-role', email: 'multi@example.test', displayName: 'Multi-role fixture',
  accountType: 'PUBLIC', status: 'ACTIVE', roles: [...PUBLIC_ROLES],
  emailVerified: false, createdAt: '2026-12-17T10:00:00.000Z',
}

it.each([['ADMIN', '/admin'], ['SUPER_ADMIN', '/super-admin']] as const)(
  'lists and prefetches authorised categories after %s MFA, then clears the cache at logout', async (role, base) => {
    const current = { id: 'fixture-staff', activeRole: role, roles: [role] }
    const staffAccount = { ...multiRoleAccount, id: 'fixture-listed-staff', displayName: 'Staff fixture', accountType: 'STAFF',
      status: 'FUTURE_STATUS', roles: ['ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'], emailVerified: true }
    const requests: Record<string, string>[] = []
    const pending = new Set<() => void>()
    let revokedRequest: AbortSignal | undefined
    publicClient.defaults.adapter = async request => ({
      config: request, status: 200, statusText: 'OK', headers: {},
      data: { data: request.url === '/api/v1/auth/login'
        ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'fixture-challenge' }
        : { accessToken: 'fixture-staff-access', refreshToken: 'fixture-staff-refresh' } },
    })
    api.defaults.adapter = async request => {
      let data: unknown = {}
      if (request.url === '/api/v1/me') data = current
      if (request.url === '/api/v1/sessions/revoke-all') {
        expect(revokedRequest?.aborted).toBe(true)
        data = { revoked: 1 }
      }
      if (request.url === '/api/v1/admin/users') {
        expect(request.headers.get('Authorization')).toBe('Bearer fixture-staff-access')
        const params = Object.fromEntries<string>(request.params)
        requests.push(params)
        if (params.page === '3') {
          const signal = request.signal as AbortSignal
          revokedRequest = signal
          await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve(), { once: true }))
        }
        if (params.role && requests.length <= 3) {
          await new Promise<void>(resolve => {
            const release = () => { pending.delete(release); resolve() }
            pending.add(release)
            request.signal?.addEventListener?.('abort', release)
          })
        }
        const page = Number(params.page)
        const size = Number(params.size)
        const records = [multiRoleAccount, staffAccount].filter(account =>
          (!params.role || account.roles.some(assigned => assigned === params.role)) &&
          (!params.accountType || account.accountType === params.accountType) &&
          (!params.status || account.status === params.status))
        const items = page === 1 ? records : []
        const total = params.accountType === 'PUBLIC' && !params.role ? 30 : records.length
        data = { items, page, size, total, hasMore: page === 1 && total > size }
      }
      return { config: request, data: { data }, status: 200, statusText: 'OK', headers: {} }
    }

    window.history.pushState({}, '', '/login')
    render(<AppProviders><App /></AppProviders>)
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Email', {}, { timeout: 10_000 }), 'staff@example.test')
    await user.type(screen.getByLabelText('Password', { exact: true }), 'fixture-password')
    await user.click(screen.getByRole('button', { name: /^Sign in$/ }))
    await screen.findByRole('heading', { name: 'Verify your identity' })
    expect(requests).toEqual([])
    await user.type(screen.getByLabelText('Authenticator or recovery code'), '123456')
    await user.click(screen.getByRole('button', { name: /^Verify$/ }))
    await screen.findByRole('heading', { name: role === 'ADMIN' ? 'Operations workspace' : 'Platform control center' })
    await waitFor(() => expect(pending.size).toBe(2))
    expect(requests).toHaveLength(3)
    expect(requests[0]).toEqual({ page: '1', size: '20' })
    expect(requests.every(request => request.page === '1')).toBe(true)
    for (const release of pending) release()
    const warmedRoles = role === 'SUPER_ADMIN' ? [...PUBLIC_ROLES, 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'] as const : PUBLIC_ROLES
    await waitFor(() => {
      for (const category of warmedRoles) {
        expect(queryClient.getQueryData(userDirectoryOptions(current, { role: category }).queryKey)).toBeDefined()
      }
    })

    function open(slug: string) {
      act(() => {
        window.history.pushState({}, '', `${base}/modules/${slug}`)
        window.dispatchEvent(new PopStateEvent('popstate'))
      })
    }
    function main() { return within(screen.getByRole('main')) }
    open('users')
    await main().findByText('2 accounts')
    expect(main().getAllByText(multiRoleAccount.displayName)).toHaveLength(1)
    expect(main().getByText('Not verified')).toBeInTheDocument()
    expect(main().getByText('Active', { selector: 'td' })).toBeInTheDocument()
    expect(main().getByText('Future Status')).toBeInTheDocument()
    for (const [slug, category] of categoryCases) {
      open(slug)
      await main().findByText(PUBLIC_ROLES.some(publicRole => publicRole === category) ? multiRoleAccount.displayName : staffAccount.displayName)
      expect(requests.filter(request => request.role === category)).toEqual([{ page: '1', size: '20', role: category }])
    }
    expect(requests).toHaveLength(10)
    open('influencers')
    await main().findByText(multiRoleAccount.displayName)
    await user.selectOptions(main().getByLabelText('Status'), 'DISABLED')
    await main().findByText('No accounts found in this category.')
    expect(requests.at(-1)).toMatchObject({ page: '1', role: 'INFLUENCER', status: 'DISABLED' })
    open('users')
    await main().findByText('2 accounts')
    await user.selectOptions(main().getByLabelText('Account type'), 'PUBLIC')
    await main().findByText('30 accounts')
    await user.click(main().getByRole('button', { name: 'Next' }))
    await main().findByText('Page 2 · 20 per page')
    expect(requests.at(-1)).toEqual({ page: '2', size: '20', accountType: 'PUBLIC' })
    expect(main().getByRole('button', { name: 'Next' })).toBeDisabled()
    await user.selectOptions(main().getByLabelText('Page size'), '10')
    await main().findByText('Page 1 · 10 per page')
    await user.selectOptions(main().getByLabelText('Account type'), 'STAFF')
    await main().findByText(staffAccount.displayName)
    expect(requests.at(-1)).toEqual({ page: '1', size: '10', accountType: 'STAFF' })

    expect(JSON.stringify(queryClient.getQueryCache().getAll().map(query => query.queryKey))).not.toContain('fixture-staff-access')
    if (role === 'ADMIN') {
      const pendingPage = queryClient.fetchQuery(userDirectoryOptions(current, { page: 3 })).catch(() => undefined)
      await waitFor(() => expect(revokedRequest?.aborted).toBe(false))
      await user.click(screen.getByRole('link', { name: /Account settings for/ }))
      vi.spyOn(window, 'confirm').mockReturnValue(true)
      await user.click(await screen.findByRole('button', { name: 'Sign out everywhere' }))
      await pendingPage
      expect(revokedRequest?.aborted).toBe(true)
    } else {
      await user.click(screen.getByRole('button', { name: 'Sign out' }))
    }
    await screen.findByRole('heading', { name: 'Welcome back' })
    expect(queryClient.getQueriesData({ queryKey: ['/api/v1/admin/users'] })).toEqual([])
    expect(tokens.getAccess()).toBeNull()
  }, 30_000,
)

it('keeps an authenticated Team Member outside both directory workspaces', async () => {
  tokens.set({ accessToken: 'fixture-member-access' })
  store.dispatch(setUser({ id: 'fixture-member', activeRole: 'TEAM_MEMBER' }))
  const requests: string[] = []
  api.defaults.adapter = async request => {
    requests.push(request.url ?? '')
    return { config: request, data: { data: {} }, status: 200, statusText: 'OK', headers: {} }
  }
  window.history.pushState({}, '', '/super-admin/modules/brands')
  render(<AppProviders><App /></AppProviders>)
  await screen.findByRole('heading', { name: 'Access denied' })
  expect(requests).not.toContain('/api/v1/admin/users')
})
