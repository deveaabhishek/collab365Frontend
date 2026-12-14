import { cleanup, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthGuard } from '../../src/guards/RouteGuards'
import SuperAdminGuard from '../../src/guards/SuperAdminGuard'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'
import { USER_ROLES } from '../../src/constants/roles'
import { adminModules, getAdminModule, superAdminCapabilities } from '../../src/features/super-admin/capabilities'

function renderGuard() {
  render(<Provider store={store}><MemoryRouter initialEntries={['/staff/super-admin']}><Routes><Route element={<AuthGuard />}><Route element={<SuperAdminGuard />}><Route path="/staff/super-admin" element={<div>Private control panel</div>} /></Route></Route><Route path="/login" element={<div>Sign in required</div>} /><Route path="/forbidden" element={<div>Access denied</div>} /></Routes></MemoryRouter></Provider>)
}

describe('Super Admin boundary', () => {
  it('requires authentication and the active SUPER_ADMIN role', () => {
    store.dispatch(clearUser())
    renderGuard()
    expect(screen.getByText('Sign in required')).toBeInTheDocument()
    cleanup()
    for (const role of USER_ROLES) {
      store.dispatch(setUser({ activeRole: role, roles: [role] }))
      renderGuard()
      expect(screen.getByText(role === 'SUPER_ADMIN' ? 'Private control panel' : 'Access denied')).toBeInTheDocument()
      cleanup()
    }
    store.dispatch(clearUser())
  })

  it('keeps all proposed administration modules backend-pending', () => {
    expect(adminModules.length).toBeGreaterThan(25)
    expect(new Set(adminModules.map(module => module.slug)).size).toBe(adminModules.length)
    expect(getAdminModule('users')?.priority).toBe('P0')
    expect(getAdminModule('administrators')?.priority).toBe('P0')
    expect(superAdminCapabilities.userAdministration).toBe('BACKEND_PENDING')
    expect(superAdminCapabilities.ownSessions).toBe('DOCUMENTED')
  })
})
