import { useQuery } from '@tanstack/react-query'
import { rolesApi } from '../../../api/endpoints'
import { Card } from '../../../components/ui'
import { useAuth } from '../../../features/auth/useAuth'
import { label, record } from '../../../lib/data'

export default function TeamManagerPermissionsPage() {
  const { user } = useAuth()
  const assigned = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const actualRole = record(active.data).role ?? record(active.data).activeRole
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">My permissions</h2><p className="mt-2 max-w-3xl text-[#66576f]">Role context is available through existing account APIs. Assigned teams, task permissions and reporting scope are not currently exposed.</p></div><div className="grid gap-5 md:grid-cols-2"><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Active role</h3><p className="mt-3 text-lg font-semibold">{active.isLoading ? 'Checking…' : active.isError ? 'Unavailable' : label(actualRole, 'Unavailable')}</p><p className="mt-2 text-sm text-[#66576f]">Signed-in account role: {user?.activeRole ?? 'Unavailable'}</p></Card><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Assigned roles</h3><p className="mt-3 text-sm text-[#66576f]">{assigned.isLoading ? 'Checking…' : assigned.isError ? 'Unavailable' : 'Role service connected. A role assignment does not grant access to every team or task.'}</p></Card></div><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Team scope unavailable</h3><p className="mt-2 text-sm leading-6 text-[#66576f]">No team selector or management action is enabled without a backend response listing authorized team identifiers and allowed actions.</p></Card></div>
}
