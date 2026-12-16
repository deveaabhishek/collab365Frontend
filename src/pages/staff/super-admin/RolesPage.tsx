import { useQuery } from '@tanstack/react-query'
import { PUBLIC_ROLES, STAFF_ROLES } from '../../../constants/roles'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { Card } from '../../../components/ui'

export default function SuperAdminRolesPage() {
  const { user } = useWorkspace()
  const { rolesApi } = useWorkspaceApi()
  const assigned = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">Roles and permissions</h2><p className="mt-2 text-[#66576f]">The ten role codes below come from the documented role inventory. Permission assignment and cross-account role changes require a restricted admin API.</p></div><div className="grid gap-5 lg:grid-cols-2"><RoleGroup title="Public roles" roles={PUBLIC_ROLES} /><RoleGroup title="Staff roles" roles={STAFF_ROLES} /></div><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Your current role context</h3><p className="mt-2 text-sm">Active role from this session: <strong>{user?.activeRole ?? 'Unavailable'}</strong></p><p className="mt-2 text-sm text-[#66576f]">Assigned roles API: {assigned.isLoading ? 'Checking…' : assigned.isError ? 'Unavailable' : 'Connected'} · Active role API: {active.isLoading ? 'Checking…' : active.isError ? 'Unavailable' : 'Connected'}</p><p className="mt-3 text-sm text-[#66576f]">Role and permission editing is unavailable. Public registration cannot create staff accounts.</p></Card></div>
}

function RoleGroup({ title, roles }: { title: string; roles: readonly string[] }) {
  return <Card className="!border-[#e0d2eb] !bg-white"><h3 className="text-lg font-bold">{title}</h3><ul className="mt-4 space-y-2">{roles.map(role => <li key={role} className="rounded-lg border border-[#e5d9ed] bg-[#fbf8fd] px-3 py-2 text-sm font-medium">{role}</li>)}</ul></Card>
}
