import { useQuery } from '@tanstack/react-query'
import { Card } from '../../../components/ui'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { label, record } from '../../../lib/data'

export default function MyPermissionsPage() {
  const { user } = useWorkspace()
  const { rolesApi } = useWorkspaceApi()
  const assigned = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const active = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const actualRole = record(active.data).role ?? record(active.data).activeRole
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">My permissions</h2><p className="mt-2 max-w-3xl text-[#66576f]">Your role context is available from the existing API. No endpoint currently provides Admin action permissions or resource scope.</p></div><div className="grid gap-5 md:grid-cols-2"><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Active role</h3><p className="mt-3 text-lg font-semibold">{active.isLoading ? 'Checking…' : active.isError ? 'Unavailable' : label(actualRole, 'Unavailable')}</p><p className="mt-2 text-sm text-[#66576f]">Signed-in account role: {user?.activeRole ?? 'Unavailable'}</p></Card><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Assigned roles</h3><p className="mt-3 text-sm text-[#66576f]">{assigned.isLoading ? 'Checking…' : assigned.isError ? 'Unavailable' : 'Role service connected. Assignment does not grant management permissions without an active role and backend authorization.'}</p></Card></div><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Action permissions and scope unavailable</h3><p className="mt-2 text-sm leading-6 text-[#66576f]">The backend must define permissions, assigned teams and allowed organizations before this page can show or enable management actions. No Super Admin permissions are inferred from the ADMIN role.</p></Card></div>
}
