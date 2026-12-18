import type { STAFF_ROLES } from '../../constants/roles'
import { adminModules, visibleAdminNavigation } from '../admin/capabilities'
import { adminModules as superAdminModules } from '../super-admin/capabilities'
import { teamManagerModules } from '../team-manager/capabilities'
import { teamMemberModules, visibleTeamMemberNavigation } from '../team-member/capabilities'

export type StaffRole = (typeof STAFF_ROLES)[number]
export type BadgeKey = 'notifications.unread'

export const staffPaths = {
  dashboard: '',
  activity: 'activity',
  permissions: 'permissions',
  today: 'today',
  roles: 'roles',
  invitations: 'invitations',
  categories: 'categories',
  health: 'health',
  notifications: 'notifications',
  settings: 'settings',
  userDirectory: 'modules/users',
  module: 'modules/:slug',
} as const

const fixedPages = {
  SUPER_ADMIN: ['dashboard', 'roles', 'invitations', 'categories', 'health', 'notifications', 'settings'],
  ADMIN: ['dashboard', 'activity', 'permissions', 'categories', 'health', 'notifications', 'settings'],
  TEAM_MANAGER: ['dashboard', 'activity', 'permissions', 'notifications', 'settings'],
  TEAM_MEMBER: ['dashboard', 'today', 'activity', 'permissions', 'notifications', 'settings'],
} as const

type RoleModules = {
  SUPER_ADMIN: typeof superAdminModules
  ADMIN: typeof adminModules
  TEAM_MANAGER: typeof teamManagerModules
  TEAM_MEMBER: typeof teamMemberModules
}

export const routePrefix = {
  SUPER_ADMIN: 'super-admin', ADMIN: 'admin', TEAM_MANAGER: 'team-manager', TEAM_MEMBER: 'team-member',
} as const

export type StaffPage<Role extends StaffRole> = (typeof fixedPages)[Role][number] | RoleModules[Role][number]['slug']
export type StaffRouteId = { [Role in StaffRole]: `${(typeof routePrefix)[Role]}.${StaffPage<Role>}` }[StaffRole]

export type StaffDestination = {
  id: StaffRouteId
  path: string
  label: string
  requiredRole: StaffRole
  availability: 'documented' | 'backend-pending'
  menuVisible: boolean
  badgeKey?: BadgeKey
}

const titles = {
  dashboard: 'Dashboard',
  activity: 'My activity',
  permissions: 'My permissions',
  today: "Today's work",
  roles: 'Roles and permissions',
  invitations: 'Invitations & Onboarding',
  categories: 'Categories',
  health: 'System health',
  notifications: 'My notifications',
  settings: 'Account and sessions',
}

const visibleAdminSlugs = new Set(visibleAdminNavigation.flatMap(group => group.items.map(item => item.slug)))
const visibleMemberSlugs = new Set(visibleTeamMemberNavigation.flatMap(group => group.items.map(item => item.slug)))

function fixedDestinations<Role extends StaffRole>(role: Role) {
  return fixedPages[role].map((page): StaffDestination => ({
    id: `${routePrefix[role]}.${page}` as StaffRouteId,
    path: staffPaths[page],
    label: page === 'settings' && role === 'SUPER_ADMIN' ? 'My account and sessions'
      : page === 'health' && role === 'ADMIN' ? 'System status' : titles[page],
    requiredRole: role,
    availability: page === 'today' || page === 'activity' || page === 'invitations' ? 'backend-pending' : 'documented',
    menuVisible: true,
    badgeKey: page === 'notifications' ? 'notifications.unread' : undefined,
  }))
}

function moduleDestinations<Role extends StaffRole>(role: Role, modules: readonly { slug: StaffPage<Role>; title: string }[], visible?: ReadonlySet<StaffPage<Role>>) {
  const superAdminDirectory = new Set(['users', 'influencers', 'brands', 'companies', 'influencer-managers', 'brand-managers', 'individuals', 'administrators', 'team-managers', 'team-members', 'general-settings'])
  return modules.map((module): StaffDestination => ({
    id: `${routePrefix[role]}.${module.slug}` as StaffRouteId,
    path: `modules/${module.slug}`,
    label: module.title,
    requiredRole: role,
    availability: (module.slug === 'users' && role === 'ADMIN') || (role === 'SUPER_ADMIN' && superAdminDirectory.has(module.slug)) ? 'documented' : 'backend-pending',
    menuVisible: visible?.has(module.slug) ?? true,
  }))
}

export const staffDestinations: Record<StaffRole, readonly StaffDestination[]> = {
  SUPER_ADMIN: [...fixedDestinations('SUPER_ADMIN'), ...moduleDestinations('SUPER_ADMIN', superAdminModules)],
  ADMIN: [...fixedDestinations('ADMIN'), ...moduleDestinations('ADMIN', adminModules, visibleAdminSlugs)],
  TEAM_MANAGER: [...fixedDestinations('TEAM_MANAGER'), ...moduleDestinations('TEAM_MANAGER', teamManagerModules)],
  TEAM_MEMBER: [...fixedDestinations('TEAM_MEMBER'), ...moduleDestinations('TEAM_MEMBER', teamMemberModules, visibleMemberSlugs)],
}

export function destinationHref(base: string, destination: StaffDestination) {
  return destination.path ? `${base}/${destination.path}` : base
}
