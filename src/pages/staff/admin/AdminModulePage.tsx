import { useWorkspace } from '../../../features/workspace/workspace'
import { Link, useParams } from 'react-router-dom'
import { Card } from '../../../components/ui'
import { getAdminModule } from '../../../features/admin/capabilities'
import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'
import StaffDirectoryPreview from '../../../features/staff-shared/StaffDirectoryPreview'

export default function AdminModulePage() {
  const { home } = useWorkspace()
  const { slug = '' } = useParams()
  const module = getAdminModule(slug)
  if (!module) return <Card><h2 className="text-xl font-bold">Module unavailable</h2><Link className="mt-4 inline-block text-[#592e9d] underline" to={home}>Return to dashboard</Link></Card>
  return <div className="space-y-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#735d82]">{module.group} · Admin scope</p><h2 className="mt-2 text-3xl font-bold tracking-tight">{module.title}</h2><p className="mt-2 max-w-3xl text-[#66576f]">{module.description}</p></div><StaffBackendPending description={module.description} /><StaffDirectoryPreview title={module.title} columns={module.columns} actions={module.actions} /></div>
}
