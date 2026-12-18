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
import { activeNavigationPath, formatBadgeCount, resolveNavigation } from '../../src/features/staff-shared/navigation'
import { navigationIcons } from '../../src/features/staff-shared/navigation-model'
import { staffDestinations } from '../../src/features/staff-shared/staff-routes'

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

  it('marks account directories as available while keeping other modules pending', () => {
    expect(adminModules.length).toBeGreaterThan(25)
    expect(new Set(adminModules.map(module => module.slug)).size).toBe(adminModules.length)
    expect(getAdminModule('users')?.priority).toBe('P0')
    expect(getAdminModule('administrators')?.priority).toBe('P0')
    expect(superAdminCapabilities.userAdministration).toBe('DOCUMENTED')
    expect(staffDestinations.SUPER_ADMIN.find(destination => destination.id === 'super-admin.influencers')?.availability).toBe('documented')
    expect(staffDestinations.SUPER_ADMIN.find(destination => destination.id === 'super-admin.payments')?.availability).toBe('backend-pending')
    expect(superAdminCapabilities.ownSessions).toBe('DOCUMENTED')
  })
})

describe('Super Admin navigation catalogue', () => {
  it('includes every existing destination once and expands nested active ancestors', () => {
    const nodes = resolveNavigation('SUPER_ADMIN')
    const paths = staffDestinations.SUPER_ADMIN.map((destination) => activeNavigationPath(nodes, destination.id))
    expect(paths.every((path) => path.length >= 2 && path.length <= 3)).toBe(true)
    expect(new Set(paths.map((path) => path.at(-1)?.id)).size).toBe(staffDestinations.SUPER_ADMIN.length)
    expect(activeNavigationPath(nodes, 'super-admin.brands').map((node) => node.id))
      .toEqual(['user-management', 'brands-businesses', 'brands'])
  })

  it('constrains server metadata to approved routes, icon IDs, and the active role', () => {
    const response = {
      version: 1,
      navigation: [
        { id: 'external', label: 'External', routeId: 'https://example.test' },
        { id: 'overview', enabled: false },
        {
          id: 'user-management', label: 'Accounts', icon: 'constructor', order: 1,
          children: [
            { id: 'users', routeId: 'unknown', enabled: true },
            { id: 'verification', enabled: true, badgeKey: 'notifications.unread' },
          ],
        },
      ],
    }

    const nodes = resolveNavigation('SUPER_ADMIN', response)
    expect(nodes[0]).toMatchObject({ id: 'user-management', label: 'Accounts', icon: navigationIcons.users })
    expect(nodes.some((node) => node.id === 'overview' || node.id === 'external')).toBe(false)
    expect(activeNavigationPath(nodes, 'super-admin.users')).toEqual([])
    expect(activeNavigationPath(nodes, 'super-admin.verification').at(-1)).toMatchObject({
      destination: { availability: 'backend-pending' },
      badgeKey: undefined,
    })
    for (const role of USER_ROLES.filter((role) => role !== 'SUPER_ADMIN')) {
      expect(activeNavigationPath(resolveNavigation(role, response), 'super-admin.users')).toEqual([])
    }
    expect(resolveNavigation(undefined, response)).toEqual([])
    expect(resolveNavigation('SUPER_ADMIN', { ...response, version: 2 })).toEqual(resolveNavigation('SUPER_ADMIN'))
  })

  it('fits large badge counts and renders zero as a count', () => {
    expect([0, 999, 1200, 12500, 1_000_000].map(formatBadgeCount))
      .toEqual(['0', '999', '1.2K', '12.5K', '999K+'])
  })
})
