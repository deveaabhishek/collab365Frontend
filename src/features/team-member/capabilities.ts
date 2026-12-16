export const teamMemberCapabilities = {
  ownAccount: 'DOCUMENTED', ownSessions: 'DOCUMENTED', ownNotifications: 'DOCUMENTED', ownRoles: 'DOCUMENTED', staffMfa: 'DOCUMENTED',
  permissions: 'BACKEND_PENDING', assignedTeam: 'BACKEND_PENDING', assignedTasks: 'BACKEND_PENDING', taskProgress: 'BACKEND_PENDING',
  submissions: 'BACKEND_PENDING', reviewFeedback: 'BACKEND_PENDING', operations: 'BACKEND_PENDING', communication: 'BACKEND_PENDING',
  assistance: 'BACKEND_PENDING', reporting: 'BACKEND_PENDING',
} as const

export type TeamMemberModule = { slug: string; title: string; group: string; description: string; columns: readonly string[]; actions: readonly string[] }
const taskColumns = ['Task ID', 'Title', 'Priority', 'Status', 'Due date', 'Reporting manager']
const submissionColumns = ['Submission ID', 'Task', 'Status', 'Submitted', 'Feedback']
const teamColumns = ['Team ID', 'Name', 'Reporting manager', 'Status']
const workColumns = ['ID', 'Title', 'Status', 'Updated']
function module<Slug extends string>(slug: Slug, title: string, group: string, description: string, columns: readonly string[] = workColumns, actions: readonly string[] = ['View details']): TeamMemberModule & { slug: Slug } { return { slug, title, group, description, columns, actions } }

export const teamMemberNavigation = [
  { group: 'My tasks', items: [
    module('all-tasks', 'All assigned tasks', 'My tasks', 'Assigned tasks need a current-member scoped list endpoint.', taskColumns, ['Search', 'Filter', 'View details']),
    module('pending-tasks', 'Pending tasks', 'My tasks', 'Pending work needs a confirmed lifecycle and assigned scope.', taskColumns),
    module('in-progress', 'In progress', 'My tasks', 'In-progress work needs a confirmed lifecycle and assigned scope.', taskColumns),
    module('overdue-tasks', 'Overdue tasks', 'My tasks', 'Overdue work needs server-defined deadline semantics.', taskColumns),
    module('blocked-tasks', 'Blocked tasks', 'My tasks', 'Blocked work needs a confirmed status and assigned scope.', taskColumns),
    module('completed-tasks', 'Completed tasks', 'My tasks', 'Completed work needs a confirmed lifecycle and assigned scope.', taskColumns),
    module('task-board', 'Task board', 'My tasks', 'Task board records require an assigned-work API.', taskColumns),
    module('task-calendar', 'Task calendar', 'My tasks', 'Calendar entries require authorized task deadlines.', taskColumns),
  ] },
  { group: 'Work submissions', items: [
    module('submit-work', 'Submit work', 'Work submissions', 'Submission requires an approved request schema and eligible assigned task.', submissionColumns, ['Submit']),
    module('my-submissions', 'My submissions', 'Work submissions', 'Submission history needs a member-scoped list API.', submissionColumns),
    module('awaiting-review', 'Awaiting review', 'Work submissions', 'Review state needs a confirmed backend lifecycle.', submissionColumns),
    module('corrections-required', 'Corrections required', 'Work submissions', 'Manager feedback needs an authorized read and revision contract.', submissionColumns),
    module('submission-history', 'Submission history', 'Work submissions', 'Submission history requires a member-scoped audit source.', submissionColumns),
  ] },
  { group: 'Operations', items: [
    module('influencer-tasks', 'Influencer tasks', 'Operations', 'Only tasks assigned to this member may be visible.'),
    module('brand-tasks', 'Brand tasks', 'Operations', 'Only tasks assigned to this member may be visible.'),
    module('company-tasks', 'Company tasks', 'Operations', 'Only tasks assigned to this member may be visible.'),
    module('campaign-tasks', 'Campaign tasks', 'Operations', 'Only tasks assigned to this member may be visible.'),
    module('verification-tasks', 'Verification tasks', 'Operations', 'Private verification work needs explicit assignment and audit.'),
    module('moderation-tasks', 'Moderation tasks', 'Operations', 'Moderation work needs explicit assignment and audit.'),
    module('support-tasks', 'Support tasks', 'Operations', 'Support work needs explicit assignment and privacy rules.'),
  ] },
  { group: 'My team', items: [
    module('team-overview', 'Team overview', 'My team', 'Assigned team information needs a member-scoped endpoint.', teamColumns),
    module('reporting-manager', 'Reporting manager', 'My team', 'Reporting relationship must come from the backend.', teamColumns),
    module('team-directory', 'Team directory', 'My team', 'Team member visibility needs an explicit privacy and scope contract.', teamColumns),
  ] },
  { group: 'Communication', items: [
    module('task-comments', 'Task comments', 'Communication', 'Comments need an assigned-task channel.'),
    module('team-messages', 'Team messages', 'Communication', 'Messaging needs a mounted private team channel.'),
    module('announcements', 'Announcements', 'Communication', 'Announcements need an authorized team feed.'),
    module('request-assistance', 'Request assistance', 'Communication', 'Assistance requests need an assigned-task contract.', workColumns, ['Request assistance']),
  ] },
  { group: 'Reports', items: [
    module('daily-report', 'Daily work report', 'Reports', 'Daily work reporting needs an approved schema and personal scope.'),
    module('weekly-report', 'Weekly report', 'Reports', 'Weekly reports require an authorized personal feed.'),
    module('monthly-report', 'Monthly report', 'Reports', 'Monthly reports require an authorized personal feed.'),
    module('my-performance', 'My performance', 'Reports', 'Personal metrics require documented definitions and privacy rules.'),
  ] },
] as const

type RegisteredTeamMemberModule = (typeof teamMemberNavigation)[number]['items'][number]
export const teamMemberModules = teamMemberNavigation.flatMap<RegisteredTeamMemberModule>(group => group.items)
const sensitivePendingModules = new Set<RegisteredTeamMemberModule['slug']>(['verification-tasks', 'moderation-tasks'])
export const visibleTeamMemberNavigation = teamMemberNavigation.map(group => ({
  group: group.group,
  items: group.items.filter(item => !sensitivePendingModules.has(item.slug)),
}))
export function getTeamMemberModule(slug: string) { return teamMemberModules.find(item => item.slug === slug) }
