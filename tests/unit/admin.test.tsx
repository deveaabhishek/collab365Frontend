import { cleanup, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AdminGuard from '../../src/guards/AdminGuard'
import SuperAdminGuard from '../../src/guards/SuperAdminGuard'
import { AuthGuard } from '../../src/guards/RouteGuards'
import { USER_ROLES } from '../../src/constants/roles'
import { adminCapabilities, adminModules, getAdminModule, visibleAdminNavigation } from '../../src/features/admin/capabilities'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'

function renderGuards() {
  render(<Provider store={store}><MemoryRouter initialEntries={['/staff/admin']}><Routes><Route element={<AuthGuard />}><Route element={<AdminGuard />}><Route path="/staff/admin" element={<div>Admin workspace</div>} /></Route><Route element={<SuperAdminGuard />}><Route path="/staff/super-admin" element={<div>Super Admin workspace</div>} /></Route></Route><Route path="/login" element={<div>Sign in required</div>} /><Route path="/forbidden" element={<div>Access denied</div>} /></Routes></MemoryRouter></Provider>)
}

describe('Admin role boundary', () => {
  it('requires a completed session with active ADMIN, excluding every other role', () => {
    store.dispatch(clearUser())
    renderGuards()
    expect(screen.getByText('Sign in required')).toBeInTheDocument()
    cleanup()
    for (const role of USER_ROLES) {
      store.dispatch(setUser({ activeRole: role, roles: [role] }))
      renderGuards()
      expect(screen.getByText(role === 'ADMIN' ? 'Admin workspace' : 'Access denied')).toBeInTheDocument()
      cleanup()
    }
    store.dispatch(clearUser())
  })

  it('does not grant Super Admin access to an Admin session', () => {
    store.dispatch(setUser({ activeRole: 'ADMIN', roles: ['ADMIN', 'SUPER_ADMIN'] }))
    render(<Provider store={store}><MemoryRouter initialEntries={['/staff/super-admin']}><Routes><Route element={<AuthGuard />}><Route element={<SuperAdminGuard />}><Route path="/staff/super-admin" element={<div>Super Admin workspace</div>} /></Route></Route><Route path="/forbidden" element={<div>Access denied</div>} /></Routes></MemoryRouter></Provider>)
    expect(screen.getByText('Access denied')).toBeInTheDocument()
    cleanup()
    store.dispatch(clearUser())
  })

  it('lists unique modules and scopes directory actions to viewing accounts', () => {
    expect(new Set(adminModules.map(item => item.slug)).size).toBe(adminModules.length)
    expect(getAdminModule('users')?.group).toBe('User management')
    expect(getAdminModule('administrators')?.actions).toEqual(['Filter', 'View account'])
    expect(getAdminModule('tasks')?.group).toBe('Team operations')
    expect(adminCapabilities.permissions).toBe('BACKEND_PENDING')
    expect(adminCapabilities.userManagement).toBe('BACKEND_PENDING')
    expect(adminCapabilities.ownSessions).toBe('DOCUMENTED')
    expect(visibleAdminNavigation.map(group => group.group)).not.toContain('Restricted finance')
  })
})
