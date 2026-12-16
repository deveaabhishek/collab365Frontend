export const teamManagerCapabilities = {
  ownAccount: 'DOCUMENTED', ownSessions: 'DOCUMENTED', ownNotifications: 'DOCUMENTED', ownRoles: 'DOCUMENTED', staffMfa: 'DOCUMENTED',
  permissions: 'BACKEND_PENDING', assignedTeams: 'BACKEND_PENDING', teamMembers: 'BACKEND_PENDING', workload: 'BACKEND_PENDING',
  tasks: 'BACKEND_PENDING', taskAssignment: 'BACKEND_PENDING', review: 'BACKEND_PENDING', operations: 'BACKEND_PENDING',
  communication: 'BACKEND_PENDING', escalations: 'BACKEND_PENDING', reporting: 'BACKEND_PENDING',
} as const

export type TeamManagerModule = { slug: string; title: string; group: string; description: string; columns: readonly string[]; actions: readonly string[] }
const teamColumns = ['Team ID', 'Team name', 'Status', 'Reporting administrator']
const taskColumns = ['Task ID', 'Title', 'Status', 'Priority', 'Due date', 'Assignee']
const memberColumns = ['Member ID', 'Name', 'Assigned team', 'Responsibilities']
const workColumns = ['ID', 'Title', 'Status', 'Updated']
function module<Slug extends string>(slug: Slug, title: string, group: string, description: string, columns: readonly string[] = workColumns, actions: readonly string[] = ['View details', 'Filter']): TeamManagerModule & { slug: Slug } { return { slug, title, group, description, columns, actions } }

export const teamManagerNavigation = [
  { group: 'Team management', items: [
    module('my-teams', 'My teams', 'Team management', 'Assigned teams need a mounted manager-scoped directory.', teamColumns),
    module('team-members', 'Team members', 'Team management', 'Members must come from an authorized assigned-team response.', memberColumns),
    module('team-workload', 'Team workload', 'Team management', 'Workload requires server-defined task counts and assigned scope.', memberColumns),
    module('team-performance', 'Team performance', 'Team management', 'Performance metrics require an authorized reporting API.', memberColumns),
  ] },
  { group: 'Task management', items: [
    module('all-tasks', 'All tasks', 'Task management', 'Tasks must be returned within assigned team scope.', taskColumns, ['Search', 'Filter', 'View details', 'Assign']),
    module('create-task', 'Create task', 'Task management', 'Task creation requires a documented schema, permission and audit contract.', taskColumns, ['Create']),
    module('task-board', 'Task board', 'Task management', 'A task board needs scoped task data and confirmed lifecycle statuses.', taskColumns),
    module('pending-tasks', 'Pending tasks', 'Task management', 'Pending work needs a confirmed status and scoped list endpoint.', taskColumns),
    module('overdue-tasks', 'Overdue tasks', 'Task management', 'Overdue work needs a backend due-date definition and scoped list.', taskColumns),
    module('completed-tasks', 'Completed tasks', 'Task management', 'Completed work needs a confirmed lifecycle and scoped list.', taskColumns),
    module('task-calendar', 'Task calendar', 'Task management', 'Calendar entries require a mounted task deadline feed.', taskColumns),
  ] },
  { group: 'Work review', items: [
    module('review-queue', 'Review queue', 'Work review', 'Submitted work needs an assigned review queue and audit contract.', taskColumns, ['View submission', 'Approve', 'Request changes']),
    module('changes-requested', 'Changes requested', 'Work review', 'Correction status requires a documented task lifecycle.', taskColumns),
    module('review-history', 'Review history', 'Work review', 'Review history requires an authorized audit feed.', taskColumns),
  ] },
  { group: 'Operations', items: [
    module('influencer-operations', 'Influencer operations', 'Operations', 'Only assigned influencer work may be visible.'),
    module('brand-operations', 'Brand operations', 'Operations', 'Only assigned brand work may be visible.'),
    module('company-operations', 'Company operations', 'Operations', 'Only assigned company work may be visible.'),
    module('campaign-operations', 'Campaign operations', 'Operations', 'Campaign monitoring requires assigned scope.'),
    module('verification-operations', 'Verification operations', 'Operations', 'Verification review needs an authorized queue.'),
    module('support-operations', 'Support operations', 'Operations', 'Support work needs assigned ticket scope.'),
  ] },
  { group: 'Communication', items: [
    module('escalations', 'Escalations', 'Communication', 'Escalations need an authorized team-scoped API.'),
    module('announcements', 'Team announcements', 'Communication', 'Announcements need an authorized team channel.'),
    module('team-messages', 'Team messages', 'Communication', 'Team messaging needs a mounted private channel.'),
  ] },
  { group: 'Reports', items: [
    module('daily-reports', 'Daily reports', 'Reports', 'Daily metrics require backend definitions and assigned scope.'),
    module('weekly-reports', 'Weekly reports', 'Reports', 'Weekly metrics require backend definitions and assigned scope.'),
    module('monthly-reports', 'Monthly reports', 'Reports', 'Monthly metrics require backend definitions and assigned scope.'),
    module('task-reports', 'Task reports', 'Reports', 'Task reports require authorized server data.'),
    module('member-performance', 'Member performance', 'Reports', 'Member performance requires authorized server data and privacy rules.'),
  ] },
] as const

type RegisteredTeamManagerModule = (typeof teamManagerNavigation)[number]['items'][number]
export const teamManagerModules = teamManagerNavigation.flatMap<RegisteredTeamManagerModule>(group => group.items)
export function getTeamManagerModule(slug: string) { return teamManagerModules.find(item => item.slug === slug) }
