import { describe, expect, it } from 'vitest'
import { path, normalizeError, unwrap } from '../../src/api/client'
import { enrollmentHandoff, tokens } from '../../src/api/token-manager'
import { resolveApiConfig } from '../../src/config/api-config'
import { AxiosError } from 'axios'

describe('API safety boundaries', () => {
  it('adds the API version exactly once to endpoint suffixes', () => {
    expect(path('/me')).toBe('/api/v1/me')
    expect(path('auth/login')).toBe('/api/v1/auth/login')
  })
  it('keeps credentials in memory and clears both together', () => {
    tokens.set({ accessToken: 'access', refreshToken: 'refresh' })
    expect(tokens.getAccess()).toBe('access')
    tokens.clear()
    expect(tokens.getAccess()).toBeNull()
    expect(tokens.getRefresh()).toBeNull()
  })

  it('uses distinct deployment settings and rejects implicit or unsafe production origins', () => {
    const values = {
      VITE_API_BASE_URL: 'http://127.0.0.1:3111/',
      VITE_STAGING_API_BASE_URL: 'https://stage.example.test/',
    }
    expect(resolveApiConfig('development', values).baseUrl).toBe('http://127.0.0.1:3111')
    expect(resolveApiConfig('staging', values).baseUrl).toBe('https://stage.example.test')
    for (const baseUrl of ['http://13.210.128.182:5000', 'http://127.example.test']) {
      expect(() => resolveApiConfig('development', { VITE_API_BASE_URL: baseUrl })).toThrow('must use HTTPS')
    }
    expect(() => resolveApiConfig('production', values)).toThrow('VITE_PRODUCTION_API_BASE_URL')
    for (const baseUrl of ['https://127.0.0.1', 'http://api.example.test', 'https://api.example.test/api/v1',
      'https://user:secret@api.example.test', 'https://api.example.test?token=test']) {
      expect(() => resolveApiConfig('production', { VITE_PRODUCTION_API_BASE_URL: baseUrl })).toThrow('VITE_PRODUCTION_API_BASE_URL')
    }
    expect(resolveApiConfig('production', {
      VITE_PRODUCTION_API_BASE_URL: 'https://api.example.test/',
      VITE_API_VERSION: '/api/v2/',
      VITE_API_TIMEOUT_MS: '5000',
    })).toMatchObject({ baseUrl: 'https://api.example.test', apiVersion: '/api/v2', timeoutMs: 5000, withCredentials: false })
  })

  it('validates response envelopes and avoids exposing transport diagnostics', () => {
    expect(unwrap({ data: { data: null } })).toBeNull()
    expect(() => unwrap({ data: '<html>SPA fallback</html>' })).toThrow('unexpected response')
    expect(normalizeError(new AxiosError('debug value', 'ECONNABORTED')).message).toBe('The request timed out. Try again.')
    expect(normalizeError(new AxiosError('debug value', 'ERR_NETWORK')).message).toBe('Could not connect to the service.')
  })

  it('clears in-memory challenge handoff and replaces credentials across identities', () => {
    tokens.set({ accessToken: 'first', refreshToken: 'first-refresh' })
    tokens.set({ accessToken: 'second' })
    expect(tokens.getRefresh()).toBeNull()
    enrollmentHandoff.set({ next: 'MFA_ENROLLMENT_REQUIRED', challengeToken: 'stub' })
    tokens.clear()
    expect(enrollmentHandoff.read()).toBeNull()
  })
})
