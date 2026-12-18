import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download } from 'lucide-react'
import { Card } from '../../components/ui'
import { campaignStages, labelPeriod, money, periods, summarize, taskStatuses, type Campaign, type Task } from './data'

const chartColors = ['#60319c', '#ac75dd', '#4f7c92']

function downloadSample(campaigns: Campaign[], tasks: Task[], period: string, finance: boolean) {
  const rows = campaigns.map(campaign => {
    const summary = summarize([campaign], tasks.filter(task => task.campaign.id === campaign.id))
    return finance
      ? [campaign.id, campaign.name, campaign.month, campaign.budget, summary.revenue, summary.expenses, summary.net]
      : [campaign.id, campaign.name, campaign.month, campaign.stage, summary.tasks, summary.completed, summary.applications, summary.collaborations]
  })
  const headers = finance
    ? ['Campaign ID', 'Campaign', 'Period', 'Budget (INR)', 'Revenue (INR)', 'Expenses (INR)', 'Net (INR)']
    : ['Campaign ID', 'Campaign', 'Period', 'Stage', 'Tasks', 'Completed', 'Applications', 'Collaborations']
  const csv = [['Sample Data'], ['Reporting period', period || 'All periods'], headers, ...rows]
    .map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }))
  const link = document.createElement('a')
  link.href = url
  link.download = finance ? 'sample-revenue-report.csv' : 'sample-operations-report.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

export function Summary({ campaignRows, taskRows, finance = false }: { campaignRows: Campaign[]; taskRows: Task[]; finance?: boolean }) {
  const total = summarize(campaignRows, taskRows)
  const items = finance
    ? [['Illustrative revenue', money.format(total.revenue)], ['Illustrative expenses', money.format(total.expenses)], ['Illustrative net', money.format(total.net)]]
    : [['Active campaigns', total.active], ['Tasks completed', `${total.completed} / ${total.tasks}`], ['Review queue', total.reviews], ['Overdue tasks', total.overdue], ['Collaborations', total.collaborations], ['Pipeline conversion', `${total.conversion}%`]]
  return <dl className="grid grid-cols-2 gap-3 xl:grid-cols-3">
    {items.map(([label, value]) => <Card key={label} className="!border-[#e0d2eb] !p-4">
      <dt className="text-sm font-semibold text-[#66576f]">{label}</dt>
      <dd className="mt-2 text-xl font-bold tabular-nums text-[#35184e]">{value}</dd>
    </Card>)}
  </dl>
}

type ReportProps = {
  campaignRows: Campaign[]; taskRows: Task[]; allCampaigns: Campaign[]; allTasks: Task[];
  period: string; finance?: boolean; exportable?: boolean
}

export function ReportCharts({ campaignRows, taskRows, allCampaigns, allTasks, period, finance = false, exportable = false }: ReportProps) {
  const total = summarize(campaignRows, taskRows)
  const previous = period ? periods[periods.findIndex(item => item === period) - 1] : undefined
  const prior = previous ? summarize(allCampaigns.filter(item => item.month === previous), allTasks.filter(item => item.due.startsWith(previous))) : null
  const comparison = prior ? (finance ? money.format(total.revenue - prior.revenue)
    : `${total.completed - prior.completed} completed tasks`) : null
  const periodsForChart = period ? [1, 8, 15, 22, 29].filter(day => day <= new Date(Number(period.slice(0, 4)), Number(period.slice(5)), 0).getDate())
    .map(day => ({ name: "Day " + day, includes: (date: string) => Number(date.slice(-2)) >= day && Number(date.slice(-2)) < day + 7 }))
    : periods.map(month => ({ name: labelPeriod(month).split(' ')[0], includes: (date: string) => date.startsWith(month) }))
  const buckets = periodsForChart.map(({ name, includes }) => ({
    name, ...summarize(campaignRows.filter(campaign => includes(campaign.start)), taskRows.filter(task => includes(task.due))),
  }))
  const breakdown = finance
    ? campaignStages.map(stage => ({ label: stage, value: campaignRows.filter(item => item.stage === stage).reduce((total, item) => total + item.budget, 0) }))
    : taskStatuses.map(status => ({ label: status, value: taskRows.filter(task => task.status === status).length }))
  const max = Math.max(1, ...breakdown.map(item => item.value))

  return <div className="grid min-w-0 gap-4 xl:grid-cols-[1.7fr_1fr]">
    <Card className="min-w-0 !border-[#e0d2eb]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-lg font-bold">{finance ? 'Illustrative revenue and expenses' : 'Campaign and workload trends'}</h3>
          <p className="text-sm text-[#66576f]">{period ? labelPeriod(period) : 'September to December 2026'} · {finance ? 'INR, nontransactional figures' : 'Task deadlines and campaign start dates'}</p>
          {comparison && previous && <p className="mt-1 text-sm font-medium text-[#592e9d]">Change from {labelPeriod(previous)} · {comparison}</p>}
        </div>
        {exportable && <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-[#d8c5e7] px-3 py-2 text-sm font-semibold text-[#592e9d]" onClick={() => downloadSample(campaignRows, taskRows, period, finance)}><Download size={16} /> Export sample CSV</button>}
      </div>
      <div className="mt-4 h-[270px] w-full" aria-label={finance ? 'Sample revenue and expense chart' : 'Sample campaign and workload chart'} role="region">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={buckets} margin={{ left: 0, right: 8 }}>
            <CartesianGrid vertical={false} stroke="#ece1f2" />
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#66576f' }} />
            <YAxis width={finance ? 64 : 35} allowDecimals={false} tick={{ fontSize: 11, fill: '#66576f' }} tickFormatter={finance ? value => money.format(Number(value)) : undefined} />
            <Tooltip formatter={value => finance ? money.format(Number(value)) : Number(value)} />
            <Legend />
            {finance ? <>
              <Bar dataKey="revenue" name="Revenue" fill={chartColors[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="expenses" name="Expenses" fill={chartColors[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </> : <>
              <Bar dataKey="tasks" name="Tasks due" fill={chartColors[1]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="completed" name="Completed tasks" fill={chartColors[0]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="campaigns" name="Campaigns started" fill={chartColors[2]} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </>}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm text-[#66576f]">
        <summary className="cursor-pointer font-semibold">Chart values</summary>
        <ul className="mt-2 space-y-1">{buckets.map(bucket => <li key={bucket.name}>{bucket.name} · {finance
          ? `${money.format(bucket.revenue)} revenue, ${money.format(bucket.expenses)} expenses`
          : `${bucket.tasks} due, ${bucket.completed} completed, ${bucket.campaigns} campaigns started`}</li>)}</ul>
      </details>
    </Card>
    <Card className="!border-[#e0d2eb]">
      <h3 className="text-lg font-bold">{finance ? 'Budget by campaign stage' : 'Task status breakdown'}</h3>
      <ul className="mt-5 space-y-3">{breakdown.map(item => <li key={item.label}>
        <div className="mb-1 flex justify-between gap-3 text-sm"><span>{item.label}</span><strong className="tabular-nums">{finance ? money.format(item.value) : item.value}</strong></div>
        <div className="h-2 rounded-full bg-violet-100" aria-hidden="true"><div className="h-2 rounded-full bg-[#9155c4]" style={{ width: `${item.value * 100 / max}%` }} /></div>
      </li>)}</ul>
    </Card>
  </div>
}
