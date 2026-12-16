import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, Bell, LockKeyhole, Server } from 'lucide-react'
import { Card } from '../../../components/ui'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { record } from '../../../lib/data'

export default function AdminDashboardPage() {
  const { user, home: base, preview } = useWorkspace()
  const { authApi, healthApi, rolesApi, sessionsApi } = useWorkspaceApi()
  const ready = useQuery({ queryKey: ['admin-health-ready'], queryFn: healthApi.ready, retry: false })
  const session = useQuery({ queryKey: ['current-session'], queryFn: sessionsApi.current })
  const roles = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const mfa = useQuery({ queryKey: ['mfa-status'], queryFn: authApi.mfaStatus })
  const activeRole = record(active.data).role ?? record(active.data).activeRole
  return <div className="space-y-8"><div className="rounded-[24px] border border-[#4d3262] p-7 text-white shadow-xl lg:p-9" style={{ backgroundColor: '#21162f', backgroundImage: 'radial-gradient(ellipse at 85% 15%, #553272, transparent 55%)' }}><p className="text-xs font-bold uppercase tracking-[.18em] text-[#c7acff]">Collabs Moves 365 · Admin</p><h2 className="mt-3 text-3xl font-bold tracking-tight lg:text-4xl">Operations workspace</h2><p className="mt-3 max-w-2xl text-[#d7cae2]">Current account services use the existing APIs. Management data and actions will become available only when the backend supplies Admin permissions, resource scope and authorized endpoints.</p></div>
    <section aria-labelledby="admin-session"><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 id="admin-session" className="text-xl font-bold">Your secure session</h2><p className="text-sm text-[#695a75]">Current account and API status.</p></div><Link to={`${base}/settings`} className="text-sm font-bold text-[#592e9d] hover:underline">Manage account →</Link></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Status icon={LockKeyhole} label="Active role" value={active.isLoading ? 'Checking…' : active.isError ? 'Unavailable' : activeRole === 'ADMIN' && user?.activeRole === 'ADMIN' ? 'ADMIN' : 'Role mismatch'} detail="Current role API" /><Status icon={Activity} label="Current session" value={session.isLoading ? 'Checking…' : session.isError ? 'Unavailable' : record(session.data).id ? 'Active' : 'Status unknown'} detail="Your account session" /><Status icon={Server} label="API readiness" value={ready.isLoading ? 'Checking…' : ready.isSuccess ? (preview ? 'Sample ready' : 'Ready') : 'Unavailable'} detail={preview ? 'Sample readiness result' : 'Live /health/ready result'} /><Status icon={LockKeyhole} label="MFA status" value={mfa.isLoading ? 'Checking…' : mfa.isError ? 'Unavailable' : String(record(mfa.data).status || 'Status unknown')} detail="Current staff account" /></div></section>
    <div className="grid gap-5 lg:grid-cols-2"><Card className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">Work overview</h2><p className="mt-3 text-sm leading-6 text-[#66576f]">No authorized Admin dashboard statistics, assignments or activity feed are mounted. Counts and charts will appear only from a scoped backend response.</p><Link to={`${base}/modules/tasks`} className="mt-5 inline-block text-sm font-bold text-[#592e9d] hover:underline">View task readiness →</Link></Card><Card className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">Account services</h2><p className="mt-3 text-sm leading-6 text-[#66576f]">Notifications, sessions and MFA settings use existing account APIs. Assigned roles API: {roles.isLoading ? 'Checking…' : roles.isError ? 'Unavailable' : 'Connected'}.</p><div className="mt-5 flex flex-wrap gap-4"><Link to={`${base}/notifications`} className="inline-flex items-center gap-2 text-sm font-bold text-[#592e9d] hover:underline"><Bell size={16} /> My notifications</Link><Link to={`${base}/permissions`} className="text-sm font-bold text-[#592e9d] hover:underline">My permissions →</Link></div></Card></div>
    <Card className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">Management access</h2><p className="mt-2 text-sm leading-6 text-[#66576f]">The backend has not mounted an Admin permissions or scope API. User, team, task, campaign, verification, support, finance and reporting actions remain unavailable. This workspace does not inherit Super Admin privileges.</p></Card>
  </div>
}

function Status({ icon: Icon, label, value, detail }: { icon: typeof Activity; label: string; value: string; detail: string }) {
  return <Card className="!border-[#e0d2eb] !bg-white"><Icon className="text-[#592e9d]" size={21} /><h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-[#766681]">{label}</h3><p className="mt-1 break-words text-xl font-bold">{value}</p><p className="mt-2 text-xs text-[#766681]">{detail}</p></Card>
}
