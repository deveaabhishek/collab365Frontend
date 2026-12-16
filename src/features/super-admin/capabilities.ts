export type AdminCapabilityStatus = 'DOCUMENTED' | 'BACKEND_PENDING' | 'CONTRACT_UNCONFIRMED'

export const superAdminCapabilities = {
  authentication: 'DOCUMENTED',
  staffMfa: 'DOCUMENTED',
  ownSessions: 'DOCUMENTED',
  ownNotifications: 'DOCUMENTED',
  ownRoles: 'DOCUMENTED',
  publicCategories: 'DOCUMENTED',
  systemHealth: 'DOCUMENTED',
  userAdministration: 'BACKEND_PENDING',
  staffAdministration: 'BACKEND_PENDING',
  teams: 'BACKEND_PENDING',
  platformReporting: 'BACKEND_PENDING',
  roleAdministration: 'BACKEND_PENDING',
  businessAdministration: 'BACKEND_PENDING',
  financeAdministration: 'BACKEND_PENDING',
  contentAdministration: 'BACKEND_PENDING',
  auditLogs: 'BACKEND_PENDING',
} as const satisfies Record<string, AdminCapabilityStatus>

export type AdminModule = {
  slug: string
  title: string
  group: string
  description: string
  columns: readonly string[]
  actions: readonly string[]
  priority: 'P0' | 'P1' | 'P2'
}

const userColumns = ['User ID', 'Display name', 'Email', 'Assigned roles', 'Account status', 'Registered']
const userActions = ['Search', 'Filter', 'View details', 'Create', 'Edit', 'Suspend', 'Restore', 'Manage roles', 'Revoke sessions']
const businessColumns = ['ID', 'Name', 'Status', 'Created']
const businessActions = ['Search', 'Filter', 'View details', 'Create', 'Edit']

function module<Slug extends string>(slug: Slug, title: string, group: string, description: string, priority: AdminModule['priority'], columns = businessColumns, actions = businessActions): AdminModule & { slug: Slug } {
  return { slug, title, group, description, priority, columns, actions }
}

export const adminNavigation = [
  { group: 'Overview', items: [module('platform-activity', 'Platform activity', 'Overview', 'Platform-wide activity needs an authorized reporting API.', 'P1', ['Time', 'Event', 'Actor', 'Resource'], ['Filter', 'Export'])] },
  { group: 'User management', items: [
    module('users', 'All users', 'User management', 'A centralized directory for the ten documented roles needs an authorized admin users API.', 'P0', userColumns, userActions),
    module('influencers', 'Influencers', 'User management', 'Cross-account influencer search and management need an admin contract.', 'P0', userColumns, userActions),
    module('brands', 'Brands', 'User management', 'Brand account management needs an admin contract.', 'P0', userColumns, userActions),
    module('companies', 'Companies', 'User management', 'Company account management needs an admin contract.', 'P0', userColumns, userActions),
    module('influencer-managers', 'Influencer managers', 'User management', 'Manager directory and assignments need an admin contract.', 'P0', userColumns, userActions),
    module('brand-managers', 'Brand managers', 'User management', 'Manager directory and brand assignments need an admin contract.', 'P0', userColumns, userActions),
    module('individuals', 'Individuals', 'User management', 'Cross-account individual management needs an admin contract.', 'P0', userColumns, userActions),
    module('organizations', 'Organizations', 'User management', 'Existing organization APIs are scoped to the current member; platform-wide management needs an admin contract.', 'P0', ['ID', 'Name', 'Type', 'Owner', 'Status'], userActions),
  ] },
  { group: 'Staff management', items: [
    module('administrators', 'Administrators', 'Staff management', 'Staff listing, invitations and permissions require restricted admin endpoints.', 'P0', userColumns, userActions),
    module('team-managers', 'Team managers', 'Staff management', 'Team manager listing and assignments require restricted admin endpoints.', 'P0', userColumns, userActions),
    module('team-members', 'Team members', 'Staff management', 'Team member listing and assignments require restricted admin endpoints.', 'P0', userColumns, userActions),
    module('teams', 'Teams', 'Staff management', 'Internal team management APIs are not mounted.', 'P0', ['Team ID', 'Name', 'Manager', 'Members'], businessActions),
  ] },
  { group: 'Business management', items: [
    module('campaigns', 'Campaigns', 'Business management', 'Campaign administration needs a mounted policy-scoped API.', 'P1'),
    module('applications', 'Applications', 'Business management', 'Application review needs a mounted policy-scoped API.', 'P1'),
    module('collaborations', 'Collaborations', 'Business management', 'Collaboration oversight needs a mounted policy-scoped API.', 'P1'),
    module('contracts', 'Contracts', 'Business management', 'Contract review needs a mounted policy-scoped API.', 'P1'),
    module('deliverables', 'Deliverables', 'Business management', 'Deliverable review needs a mounted policy-scoped API.', 'P1'),
    module('verification', 'Verification', 'Business management', 'Verification review and private document access need a mounted, audited API.', 'P1'),
  ] },
  { group: 'Finance', items: [
    module('financial-dashboard', 'Financial dashboard', 'Finance', 'Financial metrics require authorized reporting and reconciled source data.', 'P2'),
    module('payments', 'Payments', 'Finance', 'Payment review needs an authorized finance API.', 'P2'),
    module('transactions', 'Transactions', 'Finance', 'Transaction review needs an authorized finance API.', 'P2'),
    module('refunds', 'Refunds', 'Finance', 'Refund decisions need an authorized finance API.', 'P2'),
    module('payouts', 'Payouts', 'Finance', 'Payout review needs an authorized finance API.', 'P2'),
    module('commissions', 'Commissions', 'Finance', 'Commission reporting needs an authorized finance API.', 'P2'),
    module('invoices', 'Invoices', 'Finance', 'Invoice review needs an authorized finance API.', 'P2'),
    module('subscriptions', 'Subscriptions', 'Finance', 'Subscription management needs a mounted billing API.', 'P2'),
    module('reconciliation', 'Reconciliation', 'Finance', 'Reconciliation needs authorized ledger and provider evidence.', 'P2'),
  ] },
  { group: 'Platform management', items: [
    module('content', 'Content management', 'Platform management', 'Publishing and CMS writes need a mounted admin API.', 'P2'),
    module('support', 'Support', 'Platform management', 'Support ticket administration needs a mounted API.', 'P2'),
    module('reports', 'Reports', 'Platform management', 'Platform exports and reporting need authorized server-side contracts.', 'P2'),
    module('audit-logs', 'Audit logs', 'Platform management', 'Audit log listing needs a mounted, scoped API.', 'P1', ['Time', 'Actor', 'Action', 'Resource'], ['Filter', 'Export']),
    module('security-events', 'Security events', 'Platform management', 'Security event review needs a mounted, scoped API.', 'P1', ['Time', 'Event', 'Actor', 'Status'], ['Filter', 'Export']),
    module('general-settings', 'General settings', 'Platform management', 'Platform configuration writes need a mounted API.', 'P2'),
  ] },
] as const

type RegisteredAdminModule = (typeof adminNavigation)[number]['items'][number]
export const adminModules = adminNavigation.flatMap<RegisteredAdminModule>(group => group.items)
export function getAdminModule(slug: string) { return adminModules.find(module => module.slug === slug) }
