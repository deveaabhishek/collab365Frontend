import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, Bell, LockKeyhole, Server, Users } from 'lucide-react'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { Card } from '../../../components/ui'
import { record } from '../../../lib/data'


export default function SuperAdminDashboardPage() {
  const { user, home: base, preview } = useWorkspace()
  const { authApi, healthApi, rolesApi, sessionsApi } = useWorkspaceApi()
  const ready = useQuery({ queryKey: ['admin-health-ready'], queryFn: healthApi.ready, retry: false })
  const session = useQuery({ queryKey: ['current-session'], queryFn: sessionsApi.current })
  const roles = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const mfa = useQuery({ queryKey: ['mfa-status'], queryFn: authApi.mfaStatus })

  return <div className="space-y-8">
    <div className="rounded-[24px] border border-[#4d3262] p-7 text-white shadow-xl lg:p-9" style={{ backgroundColor: '#21162f', backgroundImage: 'radial-gradient(ellipse at 85% 15%, #553272, transparent 55%)' }}><p className="text-xs font-bold uppercase tracking-[.18em] text-[#c7acff]">Collabs Moves 365 · Super Admin</p><h2 className="mt-3 text-3xl font-bold tracking-tight lg:text-4xl">Platform control center</h2><p className="mt-3 max-w-2xl text-[#d7cae2]">Review your own security status and the backend capabilities available to this workspace. Platform-wide management data will appear when its authorized API is mounted.</p></div>
    <section aria-labelledby="admin-account-status"><div className="mb-4 flex items-end justify-between gap-3"><div><h2 id="admin-account-status" className="text-xl font-bold">Your secure session</h2><p className="text-sm text-[#695a75]">These values concern your account and the connected API.</p></div><Link to={`${base}/settings`} className="text-sm font-bold text-[#592e9d] hover:underline">Manage account →</Link></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatusCard icon={LockKeyhole} label="Active role" value={user?.activeRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'Unavailable'} detail={active.isError ? 'Role API unavailable' : active.isLoading ? 'Checking role API…' : 'Current account'} />
      <StatusCard icon={Activity} label="Current session" value={session.isLoading ? 'Checking…' : session.isError ? 'Unavailable' : record(session.data).id ? 'Active' : 'Status unknown'} detail="Your account session" />
      <StatusCard icon={Server} label="API readiness" value={ready.isLoading ? 'Checking…' : ready.isSuccess ? (preview ? 'Sample ready' : 'Ready') : 'Unavailable'} detail={preview ? 'Sample readiness result' : 'Live /health/ready result'} />
      <StatusCard icon={LockKeyhole} label="MFA status" value={mfa.isLoading ? 'Checking…' : mfa.isError ? 'Unavailable' : String(record(mfa.data).status || 'Status unknown')} detail="Current staff account" />
    </div></section>
    <section className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]" aria-label="Workspace capabilities"><Card className="!border-[#e0d2eb] !bg-white"><div className="flex items-center gap-3"><Users className="text-[#592e9d]" size={22} /><h2 className="text-xl font-bold">Management modules</h2></div><p className="mt-3 text-sm leading-6 text-[#66576f]">User, staff, business and finance administration require additional mounted backend contracts. Their screens show the required fields and actions, with changes disabled until the backend confirms authorization and scope.</p><div className="mt-5 flex flex-wrap gap-3"><Link to={`${base}/modules/users`} className="rounded-lg bg-[#592e9d] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#44247b]">Open user management</Link><Link to={`${base}/roles`} className="rounded-lg border border-[#cbb8da] px-4 py-2.5 text-sm font-bold text-[#592e9d] hover:bg-[#f5edfb]">View role inventory</Link></div></Card><Card className="!border-[#e0d2eb] !bg-white"><div className="flex items-center gap-3"><Bell className="text-[#592e9d]" size={22} /><h2 className="text-xl font-bold">Account services</h2></div><p className="mt-3 text-sm leading-6 text-[#66576f]">Your notifications, sessions, assigned roles and MFA settings use documented account APIs.</p><p className="mt-4 text-sm">Role API: <strong>{roles.isLoading ? 'Checking…' : roles.isError ? 'Unavailable' : 'Connected'}</strong></p><div className="mt-5 flex flex-wrap gap-3"><Link to={`${base}/notifications`} className="text-sm font-bold text-[#592e9d] hover:underline">My notifications →</Link><Link to={`${base}/health`} className="text-sm font-bold text-[#592e9d] hover:underline">System health →</Link></div></Card></section>
    <Card className="!border-[#e0d2eb] !bg-white"><h2 className="text-xl font-bold">Platform-wide statistics</h2><p className="mt-2 text-sm text-[#66576f]">Unavailable. The current API does not provide an authorized Super Admin dashboard, user totals, revenue metrics, charts or platform activity feed.</p></Card>
  </div>
}

function StatusCard({ icon: Icon, label, value, detail }: { icon: typeof Activity; label: string; value: string; detail: string }) {
  return <Card className="!border-[#e0d2eb] !bg-white"><Icon className="text-[#592e9d]" size={21} /><h3 className="mt-4 text-xs font-bold uppercase tracking-wider text-[#766681]">{label}</h3><p className="mt-1 break-words text-xl font-bold text-[#24152d]">{value}</p><p className="mt-2 text-xs text-[#766681]">{detail}</p></Card>
}
