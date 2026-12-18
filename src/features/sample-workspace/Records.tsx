import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Card, Pagination } from '../../components/ui'
import { isOverdue, labelDate, money, taskStatuses, type Campaign, type Task, type TaskStatus } from './data'
import type { PreviewView } from './availability'

type Entry = { id: string; name: string; status: string; date: string; description: string; columns: ReactNode[]; details: ReactNode; task?: Task }

const statusClass: Record<string, string> = {
  Active: 'bg-emerald-100 text-emerald-900', Completed: 'bg-emerald-100 text-emerald-900',
  'In review': 'bg-amber-100 text-amber-900', 'In progress': 'bg-violet-100 text-violet-900',
  Blocked: 'bg-rose-100 text-rose-900', 'Corrections required': 'bg-rose-100 text-rose-900', Cancelled: 'bg-rose-100 text-rose-900',
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[status] ?? 'bg-slate-100 text-slate-800'}`}>{status}</span>
}

export const filterClass = 'w-full rounded-lg border border-[#d8c5e7] bg-white px-3 py-2 text-sm text-[#35184e] focus-visible:outline-2 focus-visible:outline-[#60319c]'
export const fieldClass = 'grid gap-1 text-sm font-semibold text-[#574164]'

function Detail({ entry, onClose, onTaskStatus }: { entry: Entry; onClose: () => void; onTaskStatus?: (id: string, status: TaskStatus) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="sample-detail-title" className="m-auto w-[min(92vw,34rem)] rounded-2xl border border-[#d8c5e7] bg-white p-6 text-[#24152d] shadow-xl backdrop:bg-[#180f23]/55">
    <div className="flex items-start justify-between gap-4">
      <div><p className="text-sm font-medium text-[#66576f]">Sample workspace data</p><h4 id="sample-detail-title" className="mt-1 text-xl font-bold">{entry.name}</h4></div>
      <form method="dialog"><button className="rounded-lg px-3 py-2 text-sm font-semibold text-[#592e9d] hover:bg-violet-50">Close</button></form>
    </div>
    <p className="my-4"><StatusBadge status={entry.status} /></p>
    {entry.details}
    {entry.task && onTaskStatus && <label className={`mt-5 ${fieldClass}`}>Sample task status
      <select className={filterClass} value={entry.task.status} onChange={event => onTaskStatus(entry.id, event.target.value as TaskStatus)}>
        {taskStatuses.map(status => <option key={status}>{status}</option>)}
      </select>
    </label>}
  </dialog>
}

function Records({ title, headers, entries, onTaskStatus }: { title: string; headers: string[]; entries: Entry[]; onTaskStatus?: (id: string, status: TaskStatus) => void }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('date')
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState('')
  const pageSize = 6
  const term = search.trim().toLowerCase()
  const results = entries.filter(entry => (!status || entry.status === status)
    && (!term || `${entry.name} ${entry.description} ${entry.id}`.toLowerCase().includes(term)))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  const current = Math.min(page, Math.max(1, Math.ceil(results.length / pageSize)))
  const selected = entries.find(entry => entry.id === selection)
  const options = [...new Set(entries.map(entry => entry.status))].sort()
  return <Card className="min-w-0 !border-[#e0d2eb]">
    <h3 className="text-lg font-bold">{title}</h3>
    <div className="my-4 grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
      <label className={fieldClass}>Search sample records<input className={filterClass} type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(1) }} /></label>
      <label className={fieldClass}>Status<select aria-label="Filter sample records by status" className={filterClass} value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
        <option value="">All statuses</option>{options.map(option => <option key={option}>{option}</option>)}
      </select></label>
      <label className={fieldClass}>Sort by<select className={filterClass} value={sort} onChange={event => { setSort(event.target.value); setPage(1) }}><option value="date">Latest date</option><option value="name">Name A to Z</option></select></label>
    </div>
    <p role="status" className="mb-3 text-sm text-[#66576f]">{results.length} sample {results.length === 1 ? 'record' : 'records'}</p>
    {results.length ? <>
      <div className="overflow-x-auto rounded-xl border border-[#e8ddf1]" tabIndex={0} role="region" aria-label={title}>
        <table className="w-full min-w-[580px] border-collapse text-left text-sm">
          <thead className="bg-[#f4edf9] text-[#513863]"><tr>{headers.map(header => <th key={header} scope="col" className="px-3 py-3">{header}</th>)}<th scope="col" className="px-3 py-3">Details</th></tr></thead>
          <tbody className="divide-y divide-[#eee5f4]">{results.slice((current - 1) * pageSize, current * pageSize).map(entry => <tr key={entry.id} className="hover:bg-violet-50">
            {entry.columns.map((value, col) => <td className="px-3 py-3" key={col}>{value}</td>)}
            <td className="px-3 py-3"><button type="button" aria-label={`View details for ${entry.name}`} onClick={() => setSelection(entry.id)} className="rounded-md px-2 py-1.5 font-semibold text-[#592e9d] hover:bg-violet-100">View</button></td>
          </tr>)}</tbody>
        </table>
      </div>
      <Pagination page={current} hasNext={current * pageSize < results.length} onChange={setPage} />
    </> : <p className="rounded-xl bg-violet-50 p-4 text-sm text-[#574164]">No sample records match the selected filters.</p>}
    {selected && <Detail entry={selected} onClose={() => setSelection('')} onTaskStatus={onTaskStatus} />}
  </Card>
}

export function CampaignRecords({ items, tasks, view }: { items: Campaign[]; tasks: Task[]; view: PreviewView }) {
  const pipeline = view === 'applications' || view === 'collaborations'
  const finance = view === 'finance'
  const title = finance ? 'Campaign financial breakdown' : pipeline ? view === 'applications' ? 'Applications by campaign' : 'Collaboration pipeline' : 'Campaign records'
  const headers = ['Campaign', 'Stage', ...(finance ? ['Budget', 'Revenue', 'Expenses', 'Net'] : pipeline ? ['Applications', 'Collaborations', 'Conversion'] : ['Category', 'End date', 'Deliverables'])]
  const entries = items.map(campaign => {
    const related = tasks.filter(task => task.campaign.id === campaign.id)
    const complete = related.filter(task => task.status === 'Completed').length
    return {
      id: campaign.id, name: campaign.name, status: campaign.stage, date: campaign.end, description: `${campaign.category} ${campaign.format}`,
      columns: [<strong>{campaign.name}</strong>, <StatusBadge status={campaign.stage} />, ...(finance
        ? [campaign.budget, campaign.revenue, campaign.expenses, campaign.revenue - campaign.expenses].map(amount => money.format(amount))
        : pipeline ? [campaign.applications, campaign.collaborations, campaign.applications ? `${Math.round(100 * campaign.collaborations / campaign.applications)}%` : '—']
          : [campaign.category, labelDate(campaign.end), `${complete} / ${related.length} completed`])],
      details: <div className="space-y-4 text-sm">
        <dl className="grid grid-cols-2 gap-3">
          <div><dt className="font-semibold">Format</dt><dd>{campaign.format}</dd></div>
          <div><dt className="font-semibold">Priority</dt><dd>{campaign.priority}</dd></div>
          <div><dt className="font-semibold">Dates</dt><dd>{labelDate(campaign.start)} to {labelDate(campaign.end)}</dd></div>
          <div><dt className="font-semibold">Milestone</dt><dd>{labelDate(campaign.milestone)}</dd></div>
        </dl>
        <div><h5 className="font-semibold">Related sample deliverables</h5><ul className="mt-2 space-y-2">
          {related.map(task => <li key={task.id} className="flex items-center justify-between gap-3 border-b border-violet-100 pb-2"><span>{task.title}</span><StatusBadge status={task.status} /></li>)}
        </ul></div>
      </div>,
    }
  })
  return <Records title={title} headers={headers} entries={entries} />
}

export function TaskRecords({ items, onTaskStatus }: { items: Task[]; onTaskStatus?: (id: string, status: TaskStatus) => void }) {
  const entries = items.map(task => ({
    id: task.id, name: task.title, status: task.status, date: task.due, description: task.campaign.name, task,
    columns: [<strong>{task.title}</strong>, task.campaign.name, <StatusBadge status={task.status} />,
      <span>{labelDate(task.due)}{isOverdue(task) && <strong className="ml-2 text-xs text-rose-800">Overdue</strong>}</span>],
    details: <dl className="grid grid-cols-2 gap-3 text-sm">
      <div><dt className="font-semibold">Campaign</dt><dd>{task.campaign.name}</dd></div>
      <div><dt className="font-semibold">Work type</dt><dd>{task.category}</dd></div>
      <div><dt className="font-semibold">Due</dt><dd>{labelDate(task.due)}</dd></div>
      <div><dt className="font-semibold">Sample ID</dt><dd>{task.id}</dd></div>
    </dl>,
  }))
  return <Records title="Sample tasks" headers={['Task', 'Campaign', 'Status', 'Due date']} entries={entries} onTaskStatus={onTaskStatus} />
}
