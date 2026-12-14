import { cleanup, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthGuard } from '../../src/guards/RouteGuards'
import TeamManagerGuard from '../../src/guards/TeamManagerGuard'
import AdminGuard from '../../src/guards/AdminGuard'
import { USER_ROLES } from '../../src/constants/roles'
import { teamManagerCapabilities, teamManagerModules, getTeamManagerModule } from '../../src/features/team-manager/capabilities'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'

function renderGuard(path = '/staff/team-manager') {
  render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes><Route element={<AuthGuard />}><Route element={<TeamManagerGuard />}><Route path="/staff/team-manager" element={<div>Team Manager workspace</div>} /></Route><Route element={<AdminGuard />}><Route path="/staff/admin" element={<div>Admin workspace</div>} /></Route></Route><Route path="/login" element={<div>Sign in required</div>} /><Route path="/forbidden" element={<div>Access denied</div>} /></Routes></MemoryRouter></Provider>)
}

describe('Team Manager boundary', () => {
  it('requires a completed session with active TEAM_MANAGER', () => {
    store.dispatch(clearUser())
    renderGuard()
    expect(screen.getByText('Sign in required')).toBeInTheDocument()
    cleanup()
    for (const role of USER_ROLES) {
      store.dispatch(setUser({ activeRole: role, roles: [role] }))
      renderGuard()
      expect(screen.getByText(role === 'TEAM_MANAGER' ? 'Team Manager workspace' : 'Access denied')).toBeInTheDocument()
      cleanup()
    }
    store.dispatch(clearUser())
  })

  it('does not inherit Admin access from an assigned role', () => {
    store.dispatch(setUser({ activeRole: 'TEAM_MANAGER', roles: ['TEAM_MANAGER', 'ADMIN'] }))
    renderGuard('/staff/admin')
    expect(screen.getByText('Access denied')).toBeInTheDocument()
    cleanup()
    store.dispatch(clearUser())
  })

  it('keeps task and team capabilities backend pending', () => {
    expect(teamManagerModules).toHaveLength(28)
    expect(new Set(teamManagerModules.map(item => item.slug)).size).toBe(teamManagerModules.length)
    expect(getTeamManagerModule('all-tasks')?.group).toBe('Task management')
    expect(teamManagerCapabilities.assignedTeams).toBe('BACKEND_PENDING')
    expect(teamManagerCapabilities.taskAssignment).toBe('BACKEND_PENDING')
    expect(teamManagerCapabilities.ownNotifications).toBe('DOCUMENTED')
  })
})
