import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError } from 'axios'
import { afterEach, expect, it, vi } from 'vitest'
import { api, publicClient } from '../../src/api/client'
import { tokens } from '../../src/api/token-manager'
import App from '../../src/app/App'
import { AppProviders } from '../../src/app/AppProviders'
import { queryClient } from '../../src/app/query-client'
import { store } from '../../src/store'
import { clearUser } from '../../src/store/auth'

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
  queryClient.clear()
  tokens.clear()
  store.dispatch(clearUser())
  api.defaults.adapter = defaultPrivateAdapter
  publicClient.defaults.adapter = defaultPublicAdapter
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
        directoryRequests.push(request.params)
        if (directoryStatus !== 200) throw new AxiosError('Fixture directory failure', 'ERR_BAD_RESPONSE', request, undefined, {
          config: request, data: {}, status: directoryStatus, statusText: String(directoryStatus), headers: { 'x-request-id': 'directory-fixture' },
        })
        // An opaque transport fixture deliberately supplies no directory schema.
        return { config: request, data: 'private payload fixture', status: 200, statusText: 'OK', headers: {} }
      }
      const data = request.url === '/api/v1/me' ? { id: 'staff-fixture', activeRole: role, roles: [role] } : {}
      return { config: request, data: { data }, status: 200, statusText: 'OK', headers: {} }
    }

    window.history.pushState({}, '', '/login')
    render(<AppProviders><App /></AppProviders>)
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Email'), 'staff@example.test')
    await user.type(screen.getByLabelText('Password', { exact: true }), 'fixture-password')
    await user.click(screen.getByRole('button', { name: /^Sign in$/ }))
    await screen.findByRole('heading', { name: 'Verify your identity' })
    expect(tokens.getAccess()).toBeNull()
    expect(directoryRequests).toEqual([])
    await user.type(screen.getByLabelText('Authenticator or recovery code'), '123456')
    await user.click(screen.getByRole('button', { name: /^Verify$/ }))
    await user.click(await screen.findByRole('button', { name: 'User Management' }))
    await user.click(await screen.findByRole('link', { name: /all users/i }))
    expect(window.location.pathname).toBe(`${route}/modules/users`)

    await screen.findByText('The service is temporarily unavailable.')
    expect(screen.getByText('Request ID directory-fixture')).toBeInTheDocument()
    expect(directoryRequests).toEqual([{ page: 1, size: 20 }])

    directoryStatus = 200
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await screen.findByRole('heading', { name: 'Directory response needs verification' })
    expect(screen.queryByText('private payload fixture')).not.toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    directoryStatus = 403
    await user.click(screen.getByRole('button', { name: 'Reload' }))
    await screen.findByText('You do not have permission to view this directory.')
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    expect(directoryRequests).toEqual(Array(3).fill({ page: 1, size: 20 }))
  }, 20_000,
)
