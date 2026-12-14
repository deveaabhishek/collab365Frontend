import { Activity, Settings, ShieldCheck } from 'lucide-react'
import StaffWorkspaceLayout from '../../features/staff-shared/StaffWorkspaceLayout'
import { teamManagerNavigation, getTeamManagerModule } from '../../features/team-manager/capabilities'

const base = '/staff/team-manager'
const links = [
  { to: base, label: 'Dashboard', icon: Activity, end: true },
  { to: `${base}/activity`, label: 'My activity', icon: Activity },
  { to: `${base}/permissions`, label: 'My permissions', icon: ShieldCheck },
  { to: `${base}/notifications`, label: 'My notifications' },
  { to: `${base}/settings`, label: 'Account and sessions', icon: Settings },
]

export default function TeamManagerLayout() {
  return <StaffWorkspaceLayout base={base} workspace="Team Manager" role="TEAM_MANAGER" links={links} groups={teamManagerNavigation} moduleTitle={slug => getTeamManagerModule(slug)?.title} />
}
