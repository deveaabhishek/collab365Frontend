export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'AWAITING_REVIEW' | 'CHANGES_REQUESTED' | 'COMPLETED' | 'OVERDUE'

const labels: Record<TaskStatus, string> = {
  PENDING: 'Pending', IN_PROGRESS: 'In progress', AWAITING_REVIEW: 'Awaiting review',
  CHANGES_REQUESTED: 'Changes requested', COMPLETED: 'Completed', OVERDUE: 'Overdue',
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <span className="inline-flex rounded-full border border-[#dfd0ed] bg-[#f5effa] px-2.5 py-1 text-xs font-semibold text-[#59416d]">{labels[status]}</span>
}
