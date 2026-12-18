import { afterEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { api } from '../../src/api/client'
import { tokens } from '../../src/api/token-manager'
import { userDirectoryService } from '../../src/features/user-directory/user-directory-service'

const config = vi.hoisted(() => ({
  baseUrl: 'https://directory.example.test',
  apiVersion: '/api/v1',
  timeoutMs: 15000,
  withCredentials: false,
}))

vi.mock('../../src/config/env', () => ({ apiConfig: config }))

const defaultAdapter = api.defaults.adapter

afterEach(() => {
  config.baseUrl = 'https://directory.example.test'
  api.defaults.adapter = defaultAdapter
  tokens.clear()
  vi.restoreAllMocks()
})

describe('user directory request', () => {
  it('uses the shared HTTPS client, session header and request cancellation signal', async () => {
    const signal = new AbortController().signal
    tokens.set({ accessToken: 'transport-fixture-token' })
    api.defaults.adapter = vi.fn(async request => {
      expect(request.baseURL).toBe('https://directory.example.test')
      expect(request.url).toBe('/api/v1/admin/users')
      expect(request.method).toBe('get')
      expect(request.headers.get('Authorization')).toBe('Bearer transport-fixture-token')
      expect(request.signal).toBe(signal)
      return { data: { data: { items: [], page: 1, size: 20, total: 0, hasMore: false } }, status: 200, statusText: 'OK', headers: {}, config: request }
    })

    await expect(userDirectoryService.getUsers({}, signal)).resolves.toMatchObject({ items: [], total: 0 })
    expect(api.defaults.adapter).toHaveBeenCalledTimes(1)
  })

  it('sends the documented server-side directory filters', async () => {
    tokens.set({ accessToken: 'transport-fixture-token' })
    const filters = { page: 2, size: 20, role: 'fixture-role', accountType: 'fixture-type', status: 'fixture-status' }
    const input = { ...filters, search: 'fixture-name', registeredFrom: '2026-01-01', registeredTo: '2026-12-31', verified: 'true' as const, sort: 'name' as const }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { data: { items: [], page: 2, size: 20, total: 0, hasMore: false } } })

    await userDirectoryService.getUsers(input)

    expect(get).toHaveBeenCalledWith('/api/v1/admin/users', { params: input, signal: undefined })
  })

  it('rejects requests over HTTP or without an active session before using the transport', async () => {
    const get = vi.spyOn(api, 'get')
    await expect(userDirectoryService.getUsers()).rejects.toMatchObject({ status: 401 })
    tokens.set({ accessToken: 'transport-fixture-token' })
    config.baseUrl = 'http://127.0.0.1:3000'
    await expect(userDirectoryService.getUsers()).rejects.toThrow('requires an HTTPS API origin')
    expect(get).not.toHaveBeenCalled()
  })

  it('rejects an outstanding response after the session changes', async () => {
    tokens.set({ accessToken: 'transport-fixture-token' })
    api.defaults.adapter = async request => {
      tokens.clear()
      return { data: null, status: 200, statusText: 'OK', headers: {}, config: request }
    }

    await expect(userDirectoryService.getUsers()).rejects.toThrow('request was canceled')
  })

  it.each([401, 403])('preserves the shared client error for HTTP %i', async status => {
    tokens.set({ accessToken: 'transport-fixture-token' })
    api.defaults.adapter = vi.fn(async request => {
      throw new AxiosError('Fixture transport diagnostics', 'ERR_BAD_REQUEST', request, undefined, {
        data: {}, status, statusText: String(status), headers: { 'x-request-id': 'directory-fixture' }, config: request,
      })
    })

    await expect(userDirectoryService.getUsers()).rejects.toMatchObject({ status, requestId: 'directory-fixture' })
    expect(api.defaults.adapter).toHaveBeenCalledTimes(1)
    expect(tokens.getAccess()).toBe(status === 401 ? null : 'transport-fixture-token')
  })
})
