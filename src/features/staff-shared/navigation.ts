import { STAFF_ROLES, type UserRole } from '../../constants/roles'
import { record } from '../../lib/data'
import { adminSidebar, teamManagerSidebar } from '../admin/sidebar'
import { superAdminSidebar } from '../super-admin/sidebar'
import { teamMemberSidebar } from '../team-member/sidebar'
import { navigationIcons, type IconId, type NavigationNode, type ResolvedNavigationNode } from './navigation-model'
import { staffDestinations, type StaffDestination, type StaffRole, type StaffRouteId } from './staff-routes'

const sidebarByRole = {
  SUPER_ADMIN: superAdminSidebar,
  ADMIN: adminSidebar,
  TEAM_MANAGER: teamManagerSidebar,
  TEAM_MEMBER: teamMemberSidebar,
} satisfies Record<StaffRole, readonly NavigationNode[]>

export const staffWorkspaceLabels = {
  SUPER_ADMIN: { workspace: 'Super Admin', role: 'Super Admin' },
  ADMIN: { workspace: 'Admin', role: 'Admin' },
  TEAM_MANAGER: { workspace: 'Admin', role: 'Team Manager' },
  TEAM_MEMBER: { workspace: 'Team Member', role: 'Team Member' },
} satisfies Record<StaffRole, { workspace: string; role: string }>

export function isStaffRole(role: UserRole | undefined): role is StaffRole {
  return STAFF_ROLES.some((candidate) => candidate === role)
}

const isIconId = (value: unknown): value is IconId => typeof value === 'string' && Object.hasOwn(navigationIcons, value)

export function resolveNavigation(role: UserRole | undefined, response?: unknown): ResolvedNavigationNode[] {
  if (!isStaffRole(role)) return []
  const payload = record(response)
  const matchingRole = payload.role === undefined || payload.role === role
  const overrides = payload.version === 1 && matchingRole ? payload.navigation : undefined
  const destinations = new Map(staffDestinations[role].map((destination) => [destination.id, destination]))
  return resolveLevel(sidebarByRole[role], destinations, overrides)
}

function resolveLevel(
  nodes: readonly NavigationNode[],
  destinations: ReadonlyMap<StaffRouteId, StaffDestination>,
  overrides: unknown,
): ResolvedNavigationNode[] {
  const byId = new Map<unknown, Record<string, unknown>>()
  if (Array.isArray(overrides)) {
    for (const override of overrides) {
      const fields = record(override)
      if (!byId.has(fields.id)) byId.set(fields.id, fields)
    }
  }

  return nodes.flatMap<{ node: ResolvedNavigationNode; order: number }>((node, index) => {
    const fields = byId.get(node.id) ?? {}
    if (fields.enabled === false || (fields.routeId !== undefined && fields.routeId !== node.routeId)) return []
    const label = typeof fields.label === 'string' ? fields.label.trim().slice(0, 80) : ''
    const order = typeof fields.order === 'number' && Number.isFinite(fields.order) ? fields.order : (index + 1) * 10
    const icon = isIconId(fields.icon) ? navigationIcons[fields.icon] : node.icon ? navigationIcons[node.icon] : undefined

    if (node.children) {
      const children = resolveLevel(node.children, destinations, fields.children)
      return children.length ? [{ node: { id: node.id, label: label || node.label || node.id, icon, children }, order }] : []
    }
    const destination = destinations.get(node.routeId)
    if (!destination?.menuVisible) return []
    const badgeKey = fields.badgeKey === undefined || fields.badgeKey === destination.badgeKey ? destination.badgeKey : undefined
    return [{ node: { id: node.id, label: label || node.label || destination.label, icon, destination, badgeKey }, order }]
  }).sort((left, right) => left.order - right.order).map(({ node }) => node)
}

// Replace the metadata source here when a mounted staff navigation API exists.
export const navigationRepository = { getNavigation: (role: StaffRole) => resolveNavigation(role) }

export function activeNavigationPath(nodes: readonly ResolvedNavigationNode[], routeId?: StaffRouteId): ResolvedNavigationNode[] {
  for (const node of nodes) {
    if (node.destination?.id === routeId && node.destination) return [node]
    if (node.children) {
      const path = activeNavigationPath(node.children, routeId)
      if (path.length) return [node, ...path]
    }
  }
  return []
}

export function formatBadgeCount(count: number) {
  if (count < 1000) return String(count)
  if (count >= 1_000_000) return '999K+'
  return `${Math.floor(count / 100) / 10}K`
}
