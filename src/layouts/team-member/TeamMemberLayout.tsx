import { Activity, CalendarDays, Settings, ShieldCheck } from 'lucide-react'
import StaffWorkspaceLayout from '../../features/staff-shared/StaffWorkspaceLayout'
import { visibleTeamMemberNavigation, getTeamMemberModule } from '../../features/team-member/capabilities'

const base = '/staff/team-member'
const links = [
  { to: base, label: 'Dashboard', icon: Activity, end: true },
  { to: `${base}/today`, label: "Today's work", icon: CalendarDays },
  { to: `${base}/activity`, label: 'My activity', icon: Activity },
  { to: `${base}/permissions`, label: 'My permissions', icon: ShieldCheck },
  { to: `${base}/notifications`, label: 'My notifications' },
  { to: `${base}/settings`, label: 'Account and sessions', icon: Settings },
]

export default function TeamMemberLayout() {
  return <StaffWorkspaceLayout base={base} workspace="Team Member" role="TEAM_MEMBER" links={links} groups={visibleTeamMemberNavigation} moduleTitle={slug => getTeamMemberModule(slug)?.title} />
}
