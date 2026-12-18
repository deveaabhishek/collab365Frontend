import { useState } from 'react'
import type { UserRole } from '../../constants/roles'
import type { PreviewView } from './availability'
import { isOverdue, labelPeriod, periods, sampleAsOf, scopedData, type Task, type TaskOverrides, type TaskStatus } from './data'
import { CampaignRecords, fieldClass, filterClass, TaskRecords } from './Records'
import { ReportCharts, Summary } from './Reports'
import { Calendar, Timeline } from './Timeline'

const viewTitles = {
  overview: 'Operations overview', reports: 'Operations report', campaigns: 'Campaigns', collaborations: 'Collaboration pipeline',
  applications: 'Campaign applications', tasks: 'Work queue', activity: 'Activity timeline', calendar: 'Work calendar', finance: 'Finance illustration',
}
const workloadTitles: Partial<Record<UserRole, string>> = {
  ADMIN: 'Operations workload', TEAM_MANAGER: 'Sample team workload', TEAM_MEMBER: 'My sample work',
}
const taskViews: Record<string, (task: Task) => boolean> = {
  'pending-tasks': task => task.status === 'Pending',
  'in-progress': task => task.status === 'In progress',
  'blocked-tasks': task => task.status === 'Blocked',
  'overdue-tasks': isOverdue,
  'completed-tasks': task => task.status === 'Completed',
  'review-queue': task => task.status === 'In review',
  'task-reviews': task => task.status === 'In review',
  'awaiting-review': task => task.status === 'In review',
  'corrections-required': task => task.status === 'Corrections required',
  'changes-requested': task => task.status === 'Corrections required',
  'content-approvals': task => task.status === 'In review',
  'influencer-operations': task => task.category === 'Creator operations',
  'influencer-tasks': task => task.category === 'Creator operations',
  'campaign-tasks': task => task.category === 'Campaign delivery',
  'submit-work': task => task.status === 'In progress' || task.status === 'Corrections required',
  'my-submissions': task => task.status === 'In review' || task.status === 'Completed',
  'submission-history': task => task.status === 'Completed',
  today: task => task.due === sampleAsOf,
}

export default function SampleWorkspace({ role, view, destination, title, overrides, onTaskStatus }: {
  role: UserRole
  view: PreviewView
  destination?: string
  title?: string
  overrides?: TaskOverrides
  onTaskStatus?: (id: string, status: TaskStatus) => void
}) {
  const [period, setPeriod] = useState(view === 'calendar' ? periods[3] : '')
  const { campaigns, tasks } = scopedData(role, overrides)
  const campaignRows = period ? campaigns.filter(campaign => campaign.month === period) : campaigns
  const periodTasks = period ? tasks.filter(task => task.due.startsWith(period)) : tasks
  const slug = destination?.split('.').at(-1) ?? ''
  const taskRows = view === 'tasks' && Object.hasOwn(taskViews, slug) ? periodTasks.filter(taskViews[slug]) : periodTasks
  const finance = view === 'finance'
  const charts = view === 'overview' || view === 'reports' || finance
  const heading = view === 'overview' ? workloadTitles[role] ?? viewTitles[view] : title ?? viewTitles[view]

  return <section aria-label={`Sample ${heading}`} className="mt-6 min-w-0 space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-[#241632] px-5 py-5 text-white sm:px-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{heading}</h2>
        <p className="mt-1.5 text-sm text-[#e0cdef]">Sample workspace data · Fictional operational examples for demonstration.</p>
      </div>
      <label className={`${fieldClass} min-w-40 !text-[#e0cdef]`}>Reporting period
        <select className={filterClass} value={period} onChange={event => setPeriod(event.target.value)}>
          {view !== 'calendar' && <option value="">September–December 2026</option>}
          {periods.map(month => <option value={month} key={month}>{labelPeriod(month)}</option>)}
        </select>
      </label>
    </div>
    {charts && <>
      <Summary campaignRows={campaignRows} taskRows={periodTasks} finance={finance} />
      <ReportCharts campaignRows={campaignRows} taskRows={periodTasks} allCampaigns={campaigns} allTasks={tasks} period={period} finance={finance} exportable={view !== 'overview'} />
    </>}
    {view === 'overview' && <>
      <div className="grid min-w-0 gap-4 xl:grid-cols-2">
        <TaskRecords key={`queue-${period}`} items={periodTasks.filter(task => task.status !== 'Completed')} onTaskStatus={onTaskStatus} />
        <Timeline key={`activity-${period}`} campaigns={campaignRows} tasks={periodTasks} compact />
      </div>
      <CampaignRecords key={period} items={campaignRows} tasks={periodTasks} view="campaigns" />
    </>}
    {view === 'reports' && (slug === 'campaign-reports'
      ? <CampaignRecords key={period} items={campaignRows} tasks={periodTasks} view="collaborations" />
      : <TaskRecords key={period} items={periodTasks} />)}
    {(view === 'campaigns' || view === 'collaborations' || view === 'applications' || finance)
      && <CampaignRecords key={period} items={campaignRows} tasks={periodTasks} view={view} />}
    {view === 'tasks' && <TaskRecords key={period} items={taskRows} onTaskStatus={onTaskStatus} />}
    {view === 'activity' && <Timeline key={period} campaigns={campaignRows} tasks={periodTasks} />}
    {view === 'calendar' && <Calendar key={period} month={period} campaigns={campaignRows} tasks={periodTasks} />}
  </section>
}
