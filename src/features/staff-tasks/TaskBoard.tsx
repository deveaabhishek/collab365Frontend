import { Card } from '../../components/ui'
import { TaskStatusBadge, type TaskStatus } from './TaskStatusBadge'

const stages: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'AWAITING_REVIEW', 'CHANGES_REQUESTED', 'COMPLETED']

export function TaskBoard({ available }: { available: boolean }) {
  return <div role="region" className="grid gap-3 md:grid-cols-2 xl:grid-cols-5" aria-label="Task board readiness">{stages.map(status => <Card key={status} className="!border-[#e0d2eb] !bg-white !p-4"><TaskStatusBadge status={status} /><p className="mt-4 text-sm text-[#766681]">{available ? 'No tasks in this stage.' : 'Task data unavailable.'}</p></Card>)}</div>
}
