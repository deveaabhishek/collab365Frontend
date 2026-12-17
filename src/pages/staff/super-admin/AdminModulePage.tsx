import { useWorkspace } from '../../../features/workspace/workspace'
import { Link, useParams } from 'react-router-dom'
import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'
import { Card } from '../../../components/ui'
import { getAdminModule } from '../../../features/super-admin/capabilities'

export default function AdminModulePage() {
  const { home } = useWorkspace()
  const { slug = '' } = useParams()
  const module = getAdminModule(slug)
  if (!module) return <Card><h2 className="text-xl font-bold">Module unavailable</h2><Link className="mt-4 inline-block text-[#592e9d] underline" to={home}>Return to dashboard</Link></Card>
  return <div className="space-y-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#735d82]">{module.group} · {module.priority}</p><h2 className="mt-2 text-3xl font-bold tracking-tight">{module.title}</h2><p className="mt-2 max-w-3xl text-[#66576f]">{module.description}</p></div>
    <StaffBackendPending workspace="admin" description="This deployment has no authorized Super Admin service for this module." />
  </div>
}
