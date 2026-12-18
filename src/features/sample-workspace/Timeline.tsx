import { useState } from 'react'
import { ClipboardCheck, Flag, Send } from 'lucide-react'
import { Card, Pagination } from '../../components/ui'
import { activityFor, labelDate, sampleAsOf, type Campaign, type Task } from './data'
import { fieldClass, filterClass, StatusBadge } from './Records'

function relativeTime(timestamp: string) {
  const days = (Date.parse(sampleAsOf) - Date.parse(timestamp.slice(0, 10))) / 86_400_000
  return days === 0 ? 'Sample today' : `${days} ${days === 1 ? 'day' : 'days'} before sample date`
}

export function Timeline({ campaigns, tasks, compact = false }: { campaigns: Campaign[]; tasks: Task[]; compact?: boolean }) {
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const size = compact ? 4 : 6
  const events = activityFor(campaigns, tasks).filter(event => !category || event.category === category)
  const current = Math.min(page, Math.max(1, Math.ceil(events.length / size)))
  return <Card className="!border-[#e0d2eb]">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="text-lg font-bold">{compact ? 'Recent operational activity' : 'Operational activity'}</h3><p className="text-sm text-[#66576f]">Sample scenario dated {labelDate(sampleAsOf)}</p></div>
      {!compact && <label className={fieldClass}>Event category<select className={filterClass} value={category} onChange={event => { setCategory(event.target.value); setPage(1) }}>
        <option value="">All events</option><option>Milestone</option><option>Deliverable</option><option>Review</option>
      </select></label>}
    </div>
    {events.length ? <ol className="mt-3 divide-y divide-[#eee5f4]">{events.slice((current - 1) * size, current * size).map(event => {
      const Icon = event.category === 'Milestone' ? Flag : event.category === 'Review' ? ClipboardCheck : Send
      return <li key={event.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 py-4">
        <span className="rounded-lg bg-violet-100 p-2 text-[#592e9d]"><Icon size={18} aria-hidden="true" /></span>
        <div><div className="flex flex-wrap items-center gap-2"><h4 className="font-semibold">{event.title}</h4><StatusBadge status={event.status} /></div>
          <p className="mt-1 text-sm text-[#66576f]">{event.category} · {event.entity} · {event.description}</p>
          <p className="mt-1 text-xs text-[#66576f]"><time dateTime={event.timestamp}>{labelDate(event.timestamp.slice(0, 10))} {event.timestamp.slice(11, 16)} IST</time> · {relativeTime(event.timestamp)}</p>
        </div>
      </li>
    })}</ol> : <p className="mt-4 text-sm text-[#66576f]">No sample activity for this selection.</p>}
    {!compact && events.length > 0 && <Pagination page={current} hasNext={current * size < events.length} onChange={setPage} />}
  </Card>
}

export function Calendar({ month, campaigns, tasks }: { month: string; campaigns: Campaign[]; tasks: Task[] }) {
  const [selected, setSelected] = useState('')
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()
  const start = (new Date(month + '-01T00:00:00Z').getUTCDay() + 6) % 7
  const events = [
    ...campaigns.map(campaign => ({ id: campaign.id, date: campaign.milestone, title: campaign.name, kind: 'Milestone' })),
    ...tasks.map(task => ({ id: task.id, date: task.due, title: task.title + ' · ' + task.campaign.name, kind: 'Task due' })),
  ]
  const active = selected.startsWith(month) ? selected : (events[0]?.date ?? month + '-01')
  const countByDay = events.reduce<Record<string, number>>((counts, event) => {
    counts[event.date] = (counts[event.date] ?? 0) + 1
    return counts
  }, {})
  const dayEvents = events.filter(event => event.date === active)
  return <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
    <Card className="min-w-0 !border-[#e0d2eb] !p-4 sm:!p-6">
      <h3 className="mb-4 text-lg font-bold">Sample work calendar</h3>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span className="py-2 text-xs font-semibold text-[#66576f]" key={day}>{day}</span>)}
        {Array.from({ length: start }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
        {Array.from({ length: days }, (_, index) => {
          const date = month + '-' + String(index + 1).padStart(2, '0')
          const eventsToday = countByDay[date] ?? 0
          return <button type="button" key={date} aria-label={`${labelDate(date)}, ${eventsToday} sample events`} aria-pressed={active === date} onClick={() => setSelected(date)}
            className={`grid min-h-10 place-items-center rounded-lg border py-1 text-sm ${active === date ? 'border-[#60319c] bg-[#60319c] text-white' : 'border-violet-100 bg-white hover:bg-violet-50'}`}>
            <span>{index + 1}</span>{eventsToday > 0 && <span className="text-xs font-semibold">{eventsToday}</span>}
          </button>
        })}
      </div>
    </Card>
    <Card className="!border-[#e0d2eb]"><h3 className="text-lg font-bold">{labelDate(active)}</h3>
      {dayEvents.length ? <ul className="mt-3 divide-y divide-violet-100">{dayEvents.map(event => <li key={event.id} className="py-3"><p className="text-xs font-semibold text-[#592e9d]">{event.kind}</p><p className="mt-1 text-sm">{event.title}</p></li>)}</ul>
        : <p className="mt-3 text-sm text-[#66576f]">No sample deadlines or milestones on this date.</p>}
    </Card>
  </div>
}
