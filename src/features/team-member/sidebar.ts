import { branch, page } from '../staff-shared/navigation-model'
import type { StaffPage } from '../staff-shared/staff-routes'

const member = (id: StaffPage<'TEAM_MEMBER'>) => page(`team-member.${id}`)

export const teamMemberSidebar = [
  branch('my-workspace', 'My Workspace', [
    member('dashboard'), member('activity'),
    branch('my-team', 'My Team', [member('team-overview'), member('reporting-manager'), member('team-directory')]),
    branch('work-reports', 'My Reports', [
      member('daily-report'), member('weekly-report'), member('monthly-report'), member('my-performance'),
    ]),
  ], 'overview'),
  branch('task-management', 'Task Management', [
    member('all-tasks'), member('task-board'),
    branch('task-status', 'Task Status', [
      member('today'), member('pending-tasks'), member('in-progress'), member('overdue-tasks'),
      member('blocked-tasks'), member('completed-tasks'),
    ]),
    branch('work-submissions', 'Work Submissions', [
      member('submit-work'), member('my-submissions'), member('submission-history'),
    ]),
  ], 'list-checks'),
  branch('projects-campaigns', 'Projects & Campaigns', [
    member('campaign-tasks'),
    branch('assigned-operations', 'Assigned Operations', [
      member('influencer-tasks'), member('brand-tasks'), member('company-tasks'), member('support-tasks'),
    ]),
  ], 'briefcase'),
  branch('calendar', 'Calendar', [member('task-calendar')], 'calendar'),
  branch('communication', 'Communication', [
    member('notifications'), member('team-messages'), member('task-comments'),
    member('announcements'), member('request-assistance'),
    branch('feedback-reviews', 'Feedback & Reviews', [member('awaiting-review'), member('corrections-required')]),
  ], 'message-square'),
  branch('account-security', 'Account & Security', [member('permissions'), member('settings')], 'settings'),
]
