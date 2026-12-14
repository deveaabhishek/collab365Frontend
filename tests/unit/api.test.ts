import { describe, expect, it } from 'vitest'
import { path } from '../../src/api/client'
import { tokens } from '../../src/api/token-manager'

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
})
