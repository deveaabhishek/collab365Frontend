export const PUBLIC_ROLES = ['INFLUENCER', 'BRAND', 'COMPANY', 'INFLUENCER_MANAGER', 'BRAND_MANAGER', 'INDIVIDUAL'] as const
export const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'] as const
export const USER_ROLES = [...PUBLIC_ROLES, ...STAFF_ROLES] as const
export type UserRole = (typeof USER_ROLES)[number]
export type PublicRole = (typeof PUBLIC_ROLES)[number]

export const rolePath: Record<UserRole, string> = {
  INFLUENCER: '/dashboard/influencer',
  BRAND: '/dashboard/brand',
  COMPANY: '/dashboard/company',
  INFLUENCER_MANAGER: '/dashboard/influencer-manager',
  BRAND_MANAGER: '/dashboard/brand-manager',
  INDIVIDUAL: '/dashboard/individual',
  SUPER_ADMIN: '/staff/super-admin',
  ADMIN: '/staff/admin',
  TEAM_MANAGER: '/staff/team-manager',
  TEAM_MEMBER: '/staff/team-member',
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && USER_ROLES.some((role) => role === value)
}
