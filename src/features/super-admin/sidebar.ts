import { page as navigationPage, type NavigationNode } from '../staff-shared/navigation-model'
import type { StaffPage } from '../staff-shared/staff-routes'

const page = (id: StaffPage<'SUPER_ADMIN'>) => navigationPage(`super-admin.${id}`)
export const superAdminSidebar: readonly NavigationNode[] = [
  { id: 'overview', label: 'Overview', icon: 'overview', children: [
    page('dashboard'), page('platform-activity'), page('reports'),
  ] },
  { id: 'user-management', label: 'User Management', icon: 'users', children: [
    page('users'),
    { id: 'creators-influencers', label: 'Creators & Influencers', children: [
      page('influencers'), page('influencer-managers'),
    ] },
    { id: 'brands-businesses', label: 'Brands & Businesses', children: [
      page('brands'), page('companies'), page('brand-managers'),
    ] },
    { id: 'individuals-organizations', label: 'Individuals & Organizations', children: [
      page('individuals'), page('organizations'),
    ] },
    page('verification'),
  ] },
  { id: 'staff-management', label: 'Staff Management', icon: 'shield', children: [
    page('administrators'), page('team-managers'), page('team-members'), page('teams'), page('roles'), page('invitations'),
  ] },
  { id: 'business-management', label: 'Business Management', icon: 'briefcase', children: [
    page('campaigns'), page('applications'),
    { id: 'collaborations-projects', label: 'Collaborations & Projects', children: [
      page('collaborations'), page('contracts'), page('deliverables'),
    ] },
  ] },
  { id: 'finance-revenue', label: 'Finance & Revenue', icon: 'wallet', children: [
    { id: 'payments-payouts', label: 'Payments & Payouts', children: [
      page('payments'), page('payouts'), page('transactions'), page('refunds'), page('invoices'),
    ] },
    page('commissions'), page('subscriptions'),
    { id: 'financial-reports', label: 'Financial Reports', children: [
      page('financial-dashboard'), page('reconciliation'),
    ] },
  ] },
  { id: 'system-security', label: 'System & Security', icon: 'settings', children: [
    page('health'), page('categories'), page('general-settings'), page('content'),
    page('audit-logs'), page('security-events'), page('support'),
    { id: 'my-account', label: 'My Account', children: [
      page('notifications'), page('settings'),
    ] },
  ] },
]
