import { branch, page } from '../staff-shared/navigation-model'
import type { StaffPage } from '../staff-shared/staff-routes'

const admin = (id: StaffPage<'ADMIN'>, label?: string) => page(`admin.${id}`, label)
const manager = (id: StaffPage<'TEAM_MANAGER'>, label?: string) => page(`team-manager.${id}`, label)

export const adminSidebar = [
  branch('overview', 'Overview', [
    admin('dashboard'), admin('activity'), admin('permissions'),
  ], 'overview'),
  branch('user-management', 'User Management', [
    admin('users'),
    branch('creators-influencers', 'Creators & Influencers', [admin('influencers'), admin('influencer-managers')]),
    branch('brands-businesses', 'Brands & Businesses', [admin('brands'), admin('companies'), admin('brand-managers')]),
    branch('other-accounts', 'Other Accounts', [admin('individuals'), admin('organizations')]),
  ], 'users'),
  branch('team-operations', 'Team Operations', [
    admin('teams'), admin('administrators'), admin('team-managers'), admin('team-members'),
    branch('task-management', 'Task Management', [admin('tasks'), admin('task-reviews')]),
  ], 'users-round'),
  branch('campaign-operations', 'Campaign Operations', [
    admin('campaigns'), admin('applications'),
    branch('collaboration-work', 'Collaboration Work', [admin('collaborations'), admin('deliverables'), admin('contracts')]),
    admin('content-approvals'),
  ], 'briefcase'),
  branch('verification-moderation', 'Verification & Moderation', [
    branch('verification', 'Verification', [admin('verification-queue'), admin('pending-requests'), admin('review-history')]),
    branch('moderation', 'Moderation', [admin('reported-profiles'), admin('reported-content'), admin('moderation-history')]),
  ], 'shield'),
  branch('communication', 'Communication', [
    admin('notifications'),
    branch('support', 'Support & Disputes', [admin('support-tickets'), admin('disputes'), admin('escalations')]),
  ], 'message-square'),
  branch('reports', 'Reports', [
    admin('team-reports'), admin('campaign-reports'), admin('operational-reports'), admin('user-reports'),
  ], 'chart'),
  branch('account-security', 'Account & Security', [
    admin('settings'), admin('categories'), admin('health'),
  ], 'settings'),
]

export const teamManagerSidebar = [
  branch('overview', 'Overview', [
    manager('dashboard'), manager('activity'), manager('permissions'),
  ], 'overview'),
  branch('team-operations', 'Team Operations', [
    manager('my-teams'), manager('team-members'), manager('team-workload'), manager('team-performance'),
    branch('task-management', 'Task Management', [
      manager('all-tasks'), manager('create-task'), manager('task-board'), manager('pending-tasks'),
      manager('overdue-tasks'), manager('completed-tasks'), manager('task-calendar'),
    ]),
    branch('task-reviews', 'Task Reviews', [
      manager('review-queue'), manager('changes-requested'), manager('review-history'),
    ]),
  ], 'users-round'),
  branch('assigned-operations', 'Assigned Operations', [
    manager('campaign-operations'), manager('influencer-operations'), manager('brand-operations'),
    manager('company-operations'), manager('verification-operations'), manager('support-operations'),
  ], 'briefcase'),
  branch('communication', 'Communication', [
    manager('notifications'), manager('team-messages'), manager('announcements'), manager('escalations'),
  ], 'message-square'),
  branch('reports', 'Reports', [
    manager('daily-reports'), manager('weekly-reports'), manager('monthly-reports'),
    manager('task-reports'), manager('member-performance'),
  ], 'chart'),
  branch('account-security', 'Account & Security', [manager('settings')], 'settings'),
]
