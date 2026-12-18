import { afterEach, describe, expect, it, vi } from 'vitest'
import { AxiosError } from 'axios'
import { QueryClient } from '@tanstack/react-query'
import { api } from '../../src/api/client'
import { tokens } from '../../src/api/token-manager'
import { userDirectoryService } from '../../src/features/user-directory/user-directory-service'
import { cancelUserDirectoryRequests, scheduleUserDirectoryPrefetch, userDirectoryOptions } from '../../src/features/user-directory/directory-queries'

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

describe('directory query scope', () => {
  const staff = { id: 'fixture-staff', activeRole: 'SUPER_ADMIN' } as const

  it('isolates account, role, session and page and keeps credentials out of keys', () => {
    tokens.set({ accessToken: 'fixture-private-access', refreshToken: 'fixture-private-refresh' })
    const key = userDirectoryOptions(staff).queryKey
    expect(userDirectoryOptions(staff, { page: 1, size: 20 }).queryKey).toEqual(key)
    expect(userDirectoryOptions(staff, { page: 2 }).queryKey).not.toEqual(key)
    expect(userDirectoryOptions(staff, { role: 'BRAND', accountType: 'PUBLIC', status: 'ACTIVE' }).queryKey).not.toEqual(key)
    expect(userDirectoryOptions({ ...staff, activeRole: 'ADMIN' }).queryKey).not.toEqual(key)
    expect(userDirectoryOptions({ ...staff, activeRole: 'TEAM_MEMBER' }).enabled).toBe(false)
    expect(userDirectoryOptions({ ...staff, id: 'other-staff' }).queryKey).not.toEqual(key)
    expect(JSON.stringify(key)).not.toContain('fixture-private')
    tokens.set({ accessToken: 'next-session' })
    expect(userDirectoryOptions(staff).queryKey).not.toEqual(key)
  })

  it('aborts an outstanding first page and stops the queue at session teardown', async () => {
    tokens.set({ accessToken: 'fixture-staff-access' })
    const cache = new QueryClient()
    let received: AbortSignal | undefined
    const fetch = vi.spyOn(userDirectoryService, 'getUsers').mockImplementation((_filters, signal) => {
      received = signal
      return new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('Canceled')), { once: true })
      })
    })
    try {
      scheduleUserDirectoryPrefetch(cache, staff)
      await vi.waitFor(() => expect(received).toBeDefined())
      cancelUserDirectoryRequests(cache)
      expect(received?.aborted).toBe(true)
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(cache.getQueryData(userDirectoryOptions(staff).queryKey)).toBeUndefined()
    } finally {
      cancelUserDirectoryRequests(cache)
      cache.clear()
    }
  })

  it('stops warming further categories on a rate limit without retries', async () => {
    vi.useFakeTimers()
    tokens.set({ accessToken: 'fixture-staff-access' })
    const cache = new QueryClient()
    const empty = { items: [], page: 1, size: 20, total: 0, hasMore: false }
    const fetch = vi.spyOn(userDirectoryService, 'getUsers').mockResolvedValue(empty)
      .mockResolvedValueOnce(empty)
      .mockRejectedValueOnce(Object.assign(new Error('Rate limited'), { status: 429 }))
    try {
      scheduleUserDirectoryPrefetch(cache, staff)
      await vi.advanceTimersByTimeAsync(5000)
      expect(fetch).toHaveBeenCalledTimes(3)
      expect(fetch.mock.calls.filter(([filters]) => filters?.role === 'INFLUENCER')).toHaveLength(1)
    } finally {
      cancelUserDirectoryRequests(cache)
      cache.clear()
      vi.useRealTimers()
    }
  })
})

describe('user directory request', () => {
  it('uses the shared HTTPS client, session header and request cancellation signal', async () => {
    const controller = new AbortController()
    let requestSignal: AbortSignal | undefined
    tokens.set({ accessToken: 'transport-fixture-token' })
    api.defaults.adapter = vi.fn(async request => {
      expect(request.baseURL).toBe('https://directory.example.test')
      expect(request.url).toBe('/api/v1/admin/users')
      expect(request.method).toBe('get')
      expect(request.headers.get('Authorization')).toBe('Bearer transport-fixture-token')
      requestSignal = request.signal as AbortSignal
      expect(requestSignal.aborted).toBe(false)
      return { data: { data: { items: [], page: 1, size: 20, total: 0, hasMore: false } }, status: 200, statusText: 'OK', headers: {}, config: request }
    })

    await expect(userDirectoryService.getUsers({}, controller.signal)).resolves.toMatchObject({ items: [], total: 0 })
    controller.abort()
    expect(requestSignal?.aborted).toBe(true)
    expect(api.defaults.adapter).toHaveBeenCalledTimes(1)
  })

  it('sends the documented server-side directory filters', async () => {
    tokens.set({ accessToken: 'transport-fixture-token' })
    const filters = { page: 2, size: 20, role: 'INFLUENCER', accountType: 'PUBLIC', status: 'ACTIVE' } as const
    const input = { ...filters, search: 'fixture-name', registeredFrom: '2026-01-01', registeredTo: '2026-12-31', verified: 'true' as const, sort: 'name' as const }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { data: { items: [], page: 2, size: 20, total: 0, hasMore: false } } })

    await userDirectoryService.getUsers(input)

    expect(get).toHaveBeenCalledWith('/api/v1/admin/users', {
      params: new URLSearchParams({ page: '2', size: '20', role: 'INFLUENCER', accountType: 'PUBLIC', status: 'ACTIVE' }),
      signal: undefined,
    })
  })

  it('rejects malformed pagination and account data', async () => {
    tokens.set({ accessToken: 'transport-fixture-token' })
    const get = vi.spyOn(api, 'get')
    get.mockResolvedValueOnce({ data: { data: { items: [], page: 0, size: 20, total: 0, hasMore: false } } })
    get.mockResolvedValueOnce({ data: { data: { items: [{ id: 'partial' }], page: 1, size: 20, total: 1, hasMore: false } } })
    await expect(userDirectoryService.getUsers()).rejects.toThrow('response is invalid')
    await expect(userDirectoryService.getUsers()).rejects.toThrow('response is invalid')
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
