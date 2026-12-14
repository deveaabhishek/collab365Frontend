import { cleanup, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthGuard } from '../../src/guards/RouteGuards'
import TeamMemberGuard from '../../src/guards/TeamMemberGuard'
import TeamManagerGuard from '../../src/guards/TeamManagerGuard'
import { USER_ROLES } from '../../src/constants/roles'
import { teamMemberCapabilities, teamMemberModules, getTeamMemberModule, visibleTeamMemberNavigation } from '../../src/features/team-member/capabilities'
import { store } from '../../src/store'
import { clearUser, setUser } from '../../src/store/auth'

function renderGuard(path = '/staff/team-member') {
  render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes><Route element={<AuthGuard />}><Route element={<TeamMemberGuard />}><Route path="/staff/team-member" element={<div>Team Member workspace</div>} /></Route><Route element={<TeamManagerGuard />}><Route path="/staff/team-manager" element={<div>Team Manager workspace</div>} /></Route></Route><Route path="/login" element={<div>Sign in required</div>} /><Route path="/forbidden" element={<div>Access denied</div>} /></Routes></MemoryRouter></Provider>)
}

describe('Team Member boundary', () => {
  it('requires a completed session with active TEAM_MEMBER', () => {
    store.dispatch(clearUser())
    renderGuard()
    expect(screen.getByText('Sign in required')).toBeInTheDocument()
    cleanup()
    for (const role of USER_ROLES) {
      store.dispatch(setUser({ activeRole: role, roles: [role] }))
      renderGuard()
      expect(screen.getByText(role === 'TEAM_MEMBER' ? 'Team Member workspace' : 'Access denied')).toBeInTheDocument()
      cleanup()
    }
    store.dispatch(clearUser())
  })

  it('does not inherit Team Manager access from assigned roles', () => {
    store.dispatch(setUser({ activeRole: 'TEAM_MEMBER', roles: ['TEAM_MEMBER', 'TEAM_MANAGER'] }))
    renderGuard('/staff/team-manager')
    expect(screen.getByText('Access denied')).toBeInTheDocument()
    cleanup()
    store.dispatch(clearUser())
  })

  it('keeps task, submission and team capabilities backend pending', () => {
    expect(teamMemberModules).toHaveLength(31)
    expect(new Set(teamMemberModules.map(item => item.slug)).size).toBe(teamMemberModules.length)
    expect(getTeamMemberModule('submit-work')?.group).toBe('Work submissions')
    expect(teamMemberCapabilities.assignedTasks).toBe('BACKEND_PENDING')
    expect(teamMemberCapabilities.submissions).toBe('BACKEND_PENDING')
    expect(teamMemberCapabilities.ownNotifications).toBe('DOCUMENTED')
    expect(visibleTeamMemberNavigation.flatMap(group => group.items).map(item => item.slug)).not.toContain('verification-tasks')
    expect(visibleTeamMemberNavigation.flatMap(group => group.items).map(item => item.slug)).not.toContain('moderation-tasks')
  })
})
