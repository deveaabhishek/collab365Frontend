import { describe, expect, it } from 'vitest'
import { STAFF_ROLES } from '../../src/constants/roles'
import { activeNavigationPath, resolveNavigation, staffWorkspaceLabels } from '../../src/features/staff-shared/navigation'
import type { ResolvedNavigationNode } from '../../src/features/staff-shared/navigation-model'
import { staffDestinations } from '../../src/features/staff-shared/staff-routes'
import { directoryCategories } from '../../src/features/user-directory/directory-categories'

function leaves(nodes: readonly ResolvedNavigationNode[]): ResolvedNavigationNode[] {
  return nodes.flatMap((node) => node.children ? leaves(node.children) : [node])
}

describe('shared staff sidebar', () => {
  it('marks the Admin and Super Admin user directory as available for the active role', () => {
    for (const role of ['ADMIN', 'SUPER_ADMIN'] as const) {
      for (const category of Object.keys(directoryCategories)) {
        const directory = staffDestinations[role].find(destination => destination.path === `modules/${category}`)
        expect(directory?.availability).toBe('documented')
        expect(directory?.requiredRole).toBe(role)
      }
    }
  })
  it.each(STAFF_ROLES)('lists every approved route exactly once for %s', (role) => {
    const pages = leaves(resolveNavigation(role))
    const expected = staffDestinations[role].filter((destination) => destination.menuVisible)
    expect(pages.map((page) => page.destination?.id).sort()).toEqual(expected.map((destination) => destination.id).sort())
    expect(pages.filter((page) => page.badgeKey).map((page) => page.badgeKey)).toEqual(['notifications.unread'])
  })

  it('keeps narrower Team Manager routes inside the Admin experience', () => {
    const tree = resolveNavigation('TEAM_MANAGER')
    expect(staffWorkspaceLabels.TEAM_MANAGER.workspace).toBe('Admin')
    expect(tree.some((node) => node.id === 'user-management')).toBe(false)
    expect(activeNavigationPath(tree, 'team-manager.review-queue').map((node) => node.id))
      .toEqual(['team-operations', 'task-reviews', 'review-queue'])
    expect(activeNavigationPath(tree, 'admin.users')).toEqual([])
  })

  it('ignores mismatched role metadata and excludes locally restricted destinations', () => {
    const metadata = {
      version: 1,
      role: 'ADMIN',
      navigation: [
        { id: 'overview', enabled: false },
        { id: 'restricted-finance', children: [{ id: 'transactions', routeId: 'admin.transactions', enabled: true }] },
        { id: 'team-operations', children: [{ id: 'teams', routeId: 'super-admin.teams', enabled: true }] },
      ],
    }
    const tree = resolveNavigation('ADMIN', metadata)
    expect(tree.some((node) => node.id === 'overview')).toBe(false)
    expect(activeNavigationPath(tree, 'admin.transactions')).toEqual([])
    expect(activeNavigationPath(tree, 'admin.teams')).toEqual([])
    expect(resolveNavigation('TEAM_MANAGER', metadata)).toEqual(resolveNavigation('TEAM_MANAGER'))
    const member = resolveNavigation('TEAM_MEMBER', {
      version: 1, role: 'TEAM_MEMBER', navigation: [{
        id: 'projects-campaigns', children: [{ id: 'verification-tasks', routeId: 'team-member.verification-tasks', enabled: true }],
      }],
    })
    expect(activeNavigationPath(member, 'team-member.verification-tasks')).toEqual([])
    expect(activeNavigationPath(member, 'super-admin.administrators')).toEqual([])
  })
})
