import type { PublicRole } from '../../constants/roles'
import type { StaffRole } from '../staff-shared/staff-routes'

type StaffInvitationType = Exclude<StaffRole, 'SUPER_ADMIN'>
type InvitationType = StaffInvitationType | PublicRole

export const invitationGroups: readonly { label: string; types: readonly InvitationType[] }[] = [
  { label: 'Company Staff', types: ['ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'] },
  { label: 'Creators & Talent', types: ['INFLUENCER', 'INFLUENCER_MANAGER'] },
  { label: 'Brands & Businesses', types: ['BRAND_MANAGER', 'BRAND', 'INDIVIDUAL', 'COMPANY'] },
]

// Presentation only. The backend contract will decide fields, scope, and the membership created on acceptance.
export const invitationTypes: Record<InvitationType, { label: string; details: readonly string[] }> = {
  ADMIN: { label: 'Admin', details: ['Department', 'Authorized scope', 'Reporting structure'] },
  TEAM_MANAGER: { label: 'Team Manager', details: ['Department', 'Assigned team', 'Reporting Admin', 'Authorized scope'] },
  TEAM_MEMBER: { label: 'Team Member', details: ['Department', 'Assigned team', 'Reporting Manager', 'Authorized scope'] },
  INFLUENCER: { label: 'Influencer', details: ['Creator name', 'Social profile link', 'Primary platform', 'Content category'] },
  INFLUENCER_MANAGER: { label: 'Influencer Manager', details: ['Manager name', 'Agency name', 'Managed creators subject to creator approval'] },
  BRAND_MANAGER: { label: 'Brand Manager', details: ['Manager name', 'Associated brand', 'Business email', 'Organization relationship status'] },
  BRAND: { label: 'Brand', details: ['Brand name', 'Industry', 'Website', 'Authorized representative'] },
  INDIVIDUAL: { label: 'Individual', details: ['Full name', 'Intended marketplace participation'] },
  COMPANY: { label: 'Company', details: ['Company name', 'Industry', 'Website', 'Authorized representative'] },
}
