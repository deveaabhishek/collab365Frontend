import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthGuard, RoleGuard } from '../../src/guards/RouteGuards'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'
import { rolePath, USER_ROLES } from '../../src/constants/roles'

describe('role navigation', () => {
  it('shares the Admin route with Team Manager and keeps the other dashboards distinct', () => {
    expect(new Set(USER_ROLES).size).toBe(10)
    expect(rolePath.ADMIN).toBe('/admin')
    expect(rolePath.TEAM_MANAGER).toBe(rolePath.ADMIN)
    expect(new Set(Object.values(rolePath)).size).toBe(9)
  })
  it('denies an unauthenticated protected route', () => {
    store.dispatch(clearUser())
    render(<Provider store={store}><MemoryRouter initialEntries={['/dashboard/influencer']}><Routes><Route element={<AuthGuard />}><Route path="/dashboard/influencer" element={<div>Private</div>} /></Route><Route path="/login" element={<div>Sign in required</div>} /></Routes></MemoryRouter></Provider>)
    expect(screen.getByText('Sign in required')).toBeInTheDocument()
  })
  it('denies the wrong active role', () => {
    store.dispatch(setUser({ activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] }))
    render(<Provider store={store}><MemoryRouter initialEntries={['/dashboard/influencer']}><Routes><Route element={<RoleGuard role="INFLUENCER" />}><Route path="/dashboard/influencer" element={<div>Private</div>} /></Route><Route path="/forbidden" element={<div>Denied</div>} /></Routes></MemoryRouter></Provider>)
    expect(screen.getByText('Denied')).toBeInTheDocument()
  })
})
