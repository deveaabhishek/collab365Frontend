import { Activity, Settings, ShieldCheck } from 'lucide-react'
import StaffWorkspaceLayout from '../../features/staff-shared/StaffWorkspaceLayout'
import { visibleAdminNavigation, getAdminModule } from '../../features/admin/capabilities'

const base = '/staff/admin'
const links = [
  { to: base, label: 'Dashboard', icon: Activity, end: true },
  { to: `${base}/activity`, label: 'My activity', icon: Activity },
  { to: `${base}/permissions`, label: 'My permissions', icon: ShieldCheck },
  { to: `${base}/categories`, label: 'Categories', icon: Settings },
  { to: `${base}/health`, label: 'System status', icon: Activity },
  { to: `${base}/notifications`, label: 'My notifications' },
  { to: `${base}/settings`, label: 'Account and sessions', icon: Settings },
]

export default function AdminLayout() {
  return <StaffWorkspaceLayout base={base} workspace="Admin" role="ADMIN" links={links} groups={visibleAdminNavigation} moduleTitle={slug => getAdminModule(slug)?.title} />
}
