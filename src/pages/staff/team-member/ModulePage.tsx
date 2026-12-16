import { useWorkspace } from '../../../features/workspace/workspace'
import { Link, useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { getTeamMemberModule } from '../../../features/team-member/capabilities'
import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'
import StaffDirectoryPreview from '../../../features/staff-shared/StaffDirectoryPreview'
import { TaskBoard } from '../../../features/staff-tasks/TaskBoard'
import { TaskSubmissionPreview } from '../../../features/staff-tasks/TaskSubmissionPreview'

export default function TeamMemberModulePage() {
  const { home } = useWorkspace()
  const { slug = '' } = useParams()
  const module = getTeamMemberModule(slug)
  if (!module) return <Card><h2 className="text-xl font-bold">Module unavailable</h2><Link to={home} className="mt-4 inline-block text-[#592e9d] underline">Return to dashboard</Link></Card>
  return <div className="space-y-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#735d82]">{module.group} · Personal scope</p><h2 className="mt-2 text-3xl font-bold tracking-tight">{module.title}</h2><p className="mt-2 max-w-3xl text-[#66576f]">{module.description}</p></div><StaffBackendPending workspace="Team Member" description={module.description} />{slug === 'task-board' && <><p className="text-sm text-[#66576f]">Proposed task stages for interface planning; no assigned records or lifecycle contract are available.</p><TaskBoard available={false} /></>}{slug === 'submit-work' ? <TaskSubmissionPreview /> : <StaffDirectoryPreview title={module.title} columns={module.columns} actions={module.actions} />}</div>
}
