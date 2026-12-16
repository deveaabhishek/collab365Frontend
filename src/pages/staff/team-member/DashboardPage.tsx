import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, LockKeyhole, Server } from 'lucide-react'
import { Card } from '../../../components/ui'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { record } from '../../../lib/data'

const metrics = ['Assigned tasks', 'Due today', 'In progress', 'Awaiting review', 'Corrections required', 'Overdue tasks']
const sections = [
  { title: "Today's work", detail: 'Tasks due or scheduled today require an authorized assigned-work API.', to: '/today' },
  { title: 'Continue working', detail: 'In-progress tasks will appear from the member-scoped task feed.', to: '/modules/in-progress' },
  { title: 'Manager feedback', detail: 'Feedback and correction requests need a confirmed review contract.', to: '/modules/corrections-required' },
  { title: 'My team', detail: 'Your reporting team and manager must come from the backend.', to: '/modules/team-overview' },
]
export default function TeamMemberDashboardPage() {
  const { user, home: base, preview } = useWorkspace()
  const { authApi, healthApi, rolesApi, sessionsApi } = useWorkspaceApi()
  const ready = useQuery({ queryKey: ['team-member-health-ready'], queryFn: healthApi.ready, retry: false })
  const session = useQuery({ queryKey: ['current-session'], queryFn: sessionsApi.current })
  const roles = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const mfa = useQuery({ queryKey: ['mfa-status'], queryFn: authApi.mfaStatus })
  const role = record(active.data).role ?? record(active.data).activeRole
  return <div className="space-y-8"><div className="rounded-[24px] border border-[#4d3262] p-7 text-white shadow-xl lg:p-9" style={{ backgroundColor: '#21162f', backgroundImage: 'radial-gradient(ellipse at 85% 15%, #553272, transparent 55%)' }}><p className="text-xs font-bold uppercase tracking-[.18em] text-[#c7acff]">Collabs Moves 365 · Team Member</p><h2 className="mt-3 text-3xl font-bold tracking-tight lg:text-4xl">My work</h2><p className="mt-3 max-w-2xl text-[#d7cae2]">Your assigned tasks, deadlines and feedback will appear when the backend provides a member-scoped work feed. Current account services remain available.</p></div>
    <section aria-labelledby="member-session"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 id="member-session" className="text-xl font-bold">Your secure session</h2><p className="text-sm text-[#695a75]">Current account and API status.</p></div><Link to={`${base}/settings`} className="text-sm font-bold text-[#592e9d] hover:underline">Manage account →</Link></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Status icon={LockKeyhole} label="Active role" value={active.isLoading ? 'Checking…' : active.isError ? 'Unavailable' : role === 'TEAM_MEMBER' && user?.activeRole === 'TEAM_MEMBER' ? 'TEAM_MEMBER' : 'Role mismatch'} /><Status icon={Activity} label="Current session" value={session.isLoading ? 'Checking…' : session.isError ? 'Unavailable' : record(session.data).id ? 'Active' : 'Status unknown'} /><Status icon={Server} label="API readiness" value={ready.isLoading ? 'Checking…' : ready.isSuccess ? (preview ? 'Sample ready' : 'Ready') : 'Unavailable'} /><Status icon={LockKeyhole} label="MFA status" value={mfa.isLoading ? 'Checking…' : mfa.isError ? 'Unavailable' : String(record(mfa.data).status || 'Status unknown')} /></div></section>
    <section aria-labelledby="personal-work"><div className="mb-4"><h2 id="personal-work" className="text-xl font-bold">Personal work overview</h2><p className="text-sm text-[#695a75]">No task count is shown as zero while the assigned-work API is unavailable.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(label => <Card key={label} className="!border-[#e0d2eb] !bg-white"><h3 className="text-xs font-bold uppercase tracking-wider text-[#766681]">{label}</h3><p className="mt-3 text-lg font-bold text-[#59416d]">Unavailable</p><p className="mt-2 text-xs text-[#766681]">Member-scoped API required</p></Card>)}</div></section>
    <div className="grid gap-5 lg:grid-cols-2">{sections.map(section => <Card key={section.title} className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">{section.title}</h2><p className="mt-3 text-sm leading-6 text-[#66576f]">{section.detail}</p><Link to={base + section.to} className="mt-5 inline-block text-sm font-bold text-[#592e9d] hover:underline">View readiness →</Link></Card>)}</div><Card className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">Account services</h2><p className="mt-2 text-sm text-[#66576f]">Assigned roles API: {roles.isLoading ? 'Checking…' : roles.isError ? 'Unavailable' : 'Connected'}. This endpoint does not grant access to all team work.</p><div className="mt-4 flex flex-wrap gap-4"><Link to={`${base}/notifications`} className="text-sm font-bold text-[#592e9d] hover:underline">My notifications →</Link><Link to={`${base}/permissions`} className="text-sm font-bold text-[#592e9d] hover:underline">My permissions →</Link></div></Card>
  </div>
}
function Status({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) { return <Card className="!border-[#e0d2eb] !bg-white"><Icon className="text-[#592e9d]" size={21} /><h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-[#766681]">{label}</h3><p className="mt-1 break-words text-xl font-bold">{value}</p></Card> }
