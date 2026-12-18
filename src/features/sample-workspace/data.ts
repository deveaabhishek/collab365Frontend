import type { UserRole } from '../../constants/roles'

export const sampleAsOf = '2026-12-17'
export const periods = ['2026-09', '2026-10', '2026-11', '2026-12'] as const
export const taskStatuses = ['Pending', 'In progress', 'In review', 'Corrections required', 'Blocked', 'Completed'] as const
export type TaskStatus = (typeof taskStatuses)[number]
export type TaskOverrides = Record<string, TaskStatus>
export const campaignStages = ['Draft', 'Planned', 'Active', 'In review', 'Completed', 'Paused', 'Cancelled'] as const
export const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
export const labelPeriod = (period: string) => monthLabel.format(new Date(period + '-01T00:00:00Z'))
export const labelDate = (date: string) => dateLabel.format(new Date(date.length === 10 ? date + 'T00:00:00Z' : date))

const briefs = [
  ['Monsoon Trail Layers', 'Outdoor retail', 'Creator partnerships', 184000, 'Completed', 6, 4, 3, 21, 15],
  ['Pantry Stories', 'Food & drink', 'Short-form launch', 118000, 'Completed', 9, 5, 3, 24, 16],
  ['Corner Studio Sessions', 'Home & design', 'Editorial series', 147000, 'Paused', 5, 3, 1, 19, 12],
  ['Sunday Cycling League', 'Sports & fitness', 'Community activation', 226000, 'Completed', 12, 8, 5, 23, 16],
  ['Small Batch Tableware', 'Home & design', 'Product launch', 136000, 'Completed', 8, 6, 4, 20, 14],
  ['Field Notes in Motion', 'Travel & outdoors', 'Creator partnerships', 175000, 'Cancelled', 4, 2, 0, 25, 18],
  ['Winter Desk Reset', 'Home & design', 'Product launch', 212000, 'Completed', 13, 8, 6, 26, 21],
  ['Neighbourhood Bakes', 'Food & drink', 'Community activation', 109000, 'In review', 7, 5, 3, 20, 15],
  ['Coastal Layering Edit', 'Outdoor retail', 'Editorial series', 181000, 'Active', 8, 6, 4, 28, 25],
  ['New Year Focus Kit', 'Productivity', 'Product launch', 158000, 'In review', 8, 6, 3, 22, 22],
  ['Morning Miles Club', 'Sports & fitness', 'Community activation', 124000, 'Active', 6, 5, 2, 23, 23],
  ['Paper & Clay Workshop', 'Home & design', 'Editorial series', 96000, 'Planned', 5, 3, 1, 27, 27],
  ['After Hours Blend', 'Food & drink', 'Short-form launch', 138000, 'Draft', 3, 0, 0, 28, 28],
] as const

export const campaigns = briefs.map(([name, category, format, budget, stage, tasks, applications, collaborations, end, milestone], index) => {
  const month = periods[Math.min(3, Math.floor(index / 3))]
  const start = 2 + index % 6
  const revenue = stage === 'Completed' ? Math.round(budget * (75 + index % 4 * 4) / 100)
    : stage === 'Active' || stage === 'In review' ? Math.round(budget * (40 + index % 4 * 4) / 100) : 0
  const expenses = stage === 'Draft' || stage === 'Planned' ? 0
    : Math.round(budget * (stage === 'Cancelled' || stage === 'Paused' ? 12 : 30 + index % 5 * 4) / 100)
  return {
    id: 'SC-' + String(index + 1).padStart(3, '0'),
    name, category, format, budget, stage, tasks, applications, collaborations, month, revenue, expenses,
    start: month + '-' + String(start).padStart(2, '0'), end: month + '-' + String(end).padStart(2, '0'),
    milestone: month + '-' + String(milestone).padStart(2, '0'),
    priority: index % 4 === 1 ? 'High' : index % 3 === 0 ? 'Low' : 'Normal',
    lane: index % 3,
  }
})
export type Campaign = (typeof campaigns)[number]

const work = [
  ['Prepare creator brief', 'Campaign delivery'],
  ['Check creator profile fields', 'Creator operations'],
  ['Draft opening storyboard', 'Campaign delivery'],
  ['Reconcile creator content checklist', 'Creator operations'],
  ['Review localised caption variants', 'Campaign delivery'],
  ['Confirm sample usage dates', 'Partnerships'],
  ['Review delivery checklist', 'Partnerships'],
  ['Prepare campaign handover notes', 'Campaign delivery'],
] as const

export const tasks = campaigns.flatMap((campaign, index) => Array.from({ length: campaign.tasks }, (_, offset) => {
  const [title, category] = work[(offset + index) % work.length]
  const lastDay = Number(campaign.end.slice(-2))
  const dueDay = index === 10 && offset === 4 ? 17 : Math.min(lastDay, Number(campaign.start.slice(-2)) + 2 + offset * 2)
  const due = campaign.month + '-' + String(dueDay).padStart(2, '0')
  const status: TaskStatus = campaign.stage === 'Completed' ? 'Completed'
    : campaign.stage === 'Planned' || campaign.stage === 'Draft' ? 'Pending'
      : taskStatuses[(offset * 3 + offset % 4 + index) % taskStatuses.length]
  return { id: campaign.id + '-T' + (offset + 1), campaign, title, category, due, status, lane: offset % 3 }
}))
export type Task = (typeof tasks)[number]

export function isOverdue(task: Task) {
  return task.due < sampleAsOf && task.status !== 'Completed'
}

export function summarize(campaignsInPeriod: readonly Campaign[], tasksInPeriod: readonly Task[]) {
  const completed = tasksInPeriod.filter(task => task.status === 'Completed').length
  const revenue = campaignsInPeriod.reduce((sum, campaign) => sum + campaign.revenue, 0)
  const expenses = campaignsInPeriod.reduce((sum, campaign) => sum + campaign.expenses, 0)
  const applications = campaignsInPeriod.reduce((sum, campaign) => sum + campaign.applications, 0)
  const collaborations = campaignsInPeriod.reduce((sum, campaign) => sum + campaign.collaborations, 0)
  return {
    campaigns: campaignsInPeriod.length, active: campaignsInPeriod.filter(campaign => campaign.stage === 'Active').length,
    tasks: tasksInPeriod.length, completed, reviews: tasksInPeriod.filter(task => task.status === 'In review').length,
    overdue: tasksInPeriod.filter(isOverdue).length, revenue, expenses, net: revenue - expenses,
    applications, collaborations,
    completion: tasksInPeriod.length ? Math.round(completed * 100 / tasksInPeriod.length) : 0,
    conversion: applications ? Math.round(collaborations * 100 / applications) : 0,
  }
}

export function scopedData(role: UserRole, overrides: TaskOverrides = {}) {
  const selected = campaigns.filter(campaign => {
    if (role === 'SUPER_ADMIN') return true
    if (role === 'ADMIN') return campaign.lane !== 2
    if (role === 'TEAM_MANAGER' || role === 'TEAM_MEMBER') return campaign.lane === 1
    return campaign.lane === (role === 'INDIVIDUAL' ? 2 : role === 'BRAND' || role === 'COMPANY' || role === 'BRAND_MANAGER' ? 0 : 1)
  })
  const ids = new Set(selected.map(campaign => campaign.id))
  const scopedTasks = tasks.filter(task => ids.has(task.campaign.id) && (role !== 'TEAM_MEMBER' || task.lane === 1))
    .map(task => ({ ...task, status: overrides[task.id] ?? task.status }))
  return { campaigns: selected, tasks: scopedTasks }
}

export function activityFor(campaignsInPeriod: readonly Campaign[], tasksInPeriod: readonly Task[]) {
  return [
    ...campaignsInPeriod.filter(campaign => campaign.milestone <= sampleAsOf).map(campaign => ({
      id: campaign.id + '-milestone', category: 'Milestone', timestamp: campaign.milestone + 'T10:30:00+05:30',
      title: 'Campaign milestone reached', description: campaign.format + ' checkpoint', entity: campaign.name, status: 'Completed',
    })),
    ...tasksInPeriod.filter(task => task.due <= sampleAsOf && (task.status === 'Completed' || task.status === 'In review')).map((task, index) => ({
      id: task.id + '-activity', category: task.status === 'Completed' ? 'Deliverable' : 'Review',
      timestamp: task.due + (index % 2 ? 'T14:15:00+05:30' : 'T11:45:00+05:30'),
      title: task.status === 'Completed' ? 'Deliverable submitted' : 'Internal review requested',
      description: task.title, entity: task.campaign.name, status: task.status,
    })),
  ].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || a.id.localeCompare(b.id))
}
