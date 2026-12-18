export const adminCapabilities = {
  ownAccount: 'DOCUMENTED',
  ownSessions: 'DOCUMENTED',
  ownNotifications: 'DOCUMENTED',
  ownRoles: 'DOCUMENTED',
  staffMfa: 'DOCUMENTED',
  publicCategories: 'DOCUMENTED',
  systemHealth: 'DOCUMENTED',
  permissions: 'BACKEND_PENDING',
  scope: 'BACKEND_PENDING',
  dashboardMetrics: 'BACKEND_PENDING',
  userManagement: 'BACKEND_PENDING',
  teamOperations: 'BACKEND_PENDING',
  taskOperations: 'BACKEND_PENDING',
  campaignOperations: 'BACKEND_PENDING',
  verification: 'BACKEND_PENDING',
  moderation: 'BACKEND_PENDING',
  support: 'BACKEND_PENDING',
  finance: 'BACKEND_PENDING',
  reporting: 'BACKEND_PENDING',
} as const

export type AdminModule = {
  slug: string
  title: string
  group: string
  description: string
  columns: readonly string[]
  actions: readonly string[]
}

const userColumns = ['Display name', 'Email', 'Account type', 'Assigned roles', 'Account status', 'Email verified', 'Registered']
const userActions = ['Filter', 'View account']
const workColumns = ['ID', 'Name', 'Status', 'Updated']
const workActions = ['Search', 'Filter', 'View details', 'Update']

function module<Slug extends string>(slug: Slug, title: string, group: string, description: string, columns: readonly string[] = workColumns, actions: readonly string[] = workActions): AdminModule & { slug: Slug } {
  return { slug, title, group, description, columns, actions }
}

export const adminNavigation = [
  { group: 'User management', items: [
    module('users', 'All users', 'User management', 'Browse public and staff accounts by role, type and status.', userColumns, userActions),
    module('influencers', 'Influencers', 'User management', 'Browse accounts assigned the Influencer role.', userColumns, userActions),
    module('brands', 'Brands', 'User management', 'Browse accounts assigned the Brand role.', userColumns, userActions),
    module('companies', 'Companies', 'User management', 'Browse accounts assigned the Company role.', userColumns, userActions),
    module('influencer-managers', 'Influencer managers', 'User management', 'Browse accounts assigned the Influencer Manager role.', userColumns, userActions),
    module('brand-managers', 'Brand managers', 'User management', 'Browse accounts assigned the Brand Manager role.', userColumns, userActions),
    module('individuals', 'Individuals', 'User management', 'Browse accounts assigned the Individual role.', userColumns, userActions),
    module('organizations', 'Organizations', 'User management', 'Existing organization APIs are member scoped; Admin oversight needs a separate contract.', ['ID', 'Name', 'Owner', 'Status'], ['Search', 'Filter', 'View details', 'Edit', 'Suspend', 'Restore']),
  ] },
  { group: 'Team operations', items: [
    module('teams', 'Teams', 'Team operations', 'Team visibility must be restricted to confirmed Admin scope.'),
    module('administrators', 'Administrators', 'Team operations', 'Browse accounts assigned the Admin role.', userColumns, userActions),
    module('team-managers', 'Team managers', 'Team operations', 'Browse accounts assigned the Team Manager role.', userColumns, userActions),
    module('team-members', 'Team members', 'Team operations', 'Browse accounts assigned the Team Member role.', userColumns, userActions),
    module('tasks', 'Tasks', 'Team operations', 'Task creation and assignment need a mounted, scoped API.'),
    module('task-reviews', 'Task reviews', 'Team operations', 'Submission review needs a mounted, audited API.'),
  ] },
  { group: 'Campaign operations', items: [
    module('campaigns', 'Campaigns', 'Campaign operations', 'Campaign monitoring needs a mounted Admin scope.'),
    module('applications', 'Applications', 'Campaign operations', 'Application review needs a mounted Admin scope.'),
    module('collaborations', 'Collaborations', 'Campaign operations', 'Collaboration oversight needs a mounted Admin scope.'),
    module('deliverables', 'Deliverables', 'Campaign operations', 'Deliverable review needs a mounted Admin scope.'),
    module('contracts', 'Contracts', 'Campaign operations', 'Contract review needs a mounted Admin scope.'),
    module('content-approvals', 'Content approvals', 'Campaign operations', 'Content decisions need a mounted, audited API.'),
  ] },
  { group: 'Verification and moderation', items: [
    module('verification-queue', 'Verification queue', 'Verification and moderation', 'Private verification records need assigned scope and audited access.'),
    module('pending-requests', 'Pending requests', 'Verification and moderation', 'Pending verification requires an authorized queue.'),
    module('review-history', 'Review history', 'Verification and moderation', 'Review history requires an audited backend source.'),
    module('reported-profiles', 'Reported profiles', 'Verification and moderation', 'Profile reports need a mounted moderation API.'),
    module('reported-content', 'Reported content', 'Verification and moderation', 'Content reports need a mounted moderation API.'),
    module('moderation-history', 'Moderation history', 'Verification and moderation', 'Moderation history needs an audited backend source.'),
  ] },
  { group: 'Support', items: [
    module('support-tickets', 'Support tickets', 'Support', 'Ticket access must be assigned and authorized by the backend.'),
    module('disputes', 'Disputes', 'Support', 'Dispute review needs a mounted and audited API.'),
    module('escalations', 'Escalations', 'Support', 'Escalation review needs a mounted and audited API.'),
  ] },
  { group: 'Restricted finance', items: [
    module('transactions', 'Transactions', 'Restricted finance', 'Financial records require explicit permission and scope.'),
    module('payment-details', 'Payment details', 'Restricted finance', 'Payment details require explicit permission and scope.'),
    module('refund-requests', 'Refund requests', 'Restricted finance', 'Refund decisions require explicit permission and recent authentication.'),
    module('invoices', 'Invoices', 'Restricted finance', 'Invoice access requires explicit permission and scope.'),
  ] },
  { group: 'Reports', items: [
    module('operational-reports', 'Operational reports', 'Reports', 'Admin scoped reporting data is not mounted.'),
    module('user-reports', 'User reports', 'Reports', 'User reporting requires a scoped backend contract.'),
    module('campaign-reports', 'Campaign reports', 'Reports', 'Campaign reporting requires a scoped backend contract.'),
    module('team-reports', 'Team reports', 'Reports', 'Team reporting requires a scoped backend contract.'),
  ] },
] as const

type RegisteredAdminModule = (typeof adminNavigation)[number]['items'][number]
export const adminModules = adminNavigation.flatMap<RegisteredAdminModule>(group => group.items)
// Finance destinations require an explicit scoped backend contract.
const restrictedFinanceModules = new Set<RegisteredAdminModule['slug']>(['transactions', 'payment-details', 'refund-requests', 'invoices'])
export const visibleAdminNavigation = adminNavigation
  .map(({ group, items }) => ({ group, items: items.filter(item => !restrictedFinanceModules.has(item.slug)) }))
  .filter(group => group.items.length > 0)
export function getAdminModule(slug: string) { return adminModules.find(item => item.slug === slug) }
