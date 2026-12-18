import type { UserRole } from '../../constants/roles'

type DirectoryCategory = {
  title: string
  role?: UserRole
}

export const directoryCategories = {
  users: { title: 'All users' },
  influencers: { title: 'Influencers', role: 'INFLUENCER' },
  'influencer-managers': { title: 'Influencer managers', role: 'INFLUENCER_MANAGER' },
  brands: { title: 'Brands', role: 'BRAND' },
  'brand-managers': { title: 'Brand managers', role: 'BRAND_MANAGER' },
  companies: { title: 'Companies', role: 'COMPANY' },
  individuals: { title: 'Individuals', role: 'INDIVIDUAL' },
  administrators: { title: 'Administrators', role: 'ADMIN' },
  'team-managers': { title: 'Team managers', role: 'TEAM_MANAGER' },
  'team-members': { title: 'Team members', role: 'TEAM_MEMBER' },
} as const satisfies Record<string, DirectoryCategory>

export function isDirectoryStaff(role: UserRole | undefined): role is 'ADMIN' | 'SUPER_ADMIN' {
  return role === 'ADMIN' || role === 'SUPER_ADMIN'
}
