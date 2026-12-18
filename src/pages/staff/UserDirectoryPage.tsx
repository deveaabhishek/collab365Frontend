import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import type { ApiError } from '../../api/client'
import { tokens } from '../../api/token-manager'
import { Button, Card } from '../../components/ui'
import { apiConfig } from '../../config/env'
import { useAuth } from '../../features/auth/useAuth'
import { userDirectoryService } from '../../features/user-directory/user-directory-service'

const roles = ['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER', 'INFLUENCER', 'BRAND', 'COMPANY', 'INFLUENCER_MANAGER', 'BRAND_MANAGER', 'INDIVIDUAL']

function directoryError(error: ApiError) {
  switch (error.status) {
    case 403: return 'You do not have permission to view this directory.'
    case 404: return 'The directory endpoint could not be found.'
    case 429: return 'Too many requests. Wait before trying again.'
    default: return error.message
  }
}

export default function UserDirectoryPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [role, setRole] = useState('')
  const [accountType, setAccountType] = useState('')
  const [status, setStatus] = useState('')
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [registeredFrom, setRegisteredFrom] = useState('')
  const [registeredTo, setRegisteredTo] = useState('')
  const [verified, setVerified] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest' | 'name'>('newest')
  const secureOrigin = new URL(apiConfig.baseUrl).protocol === 'https:'
  const directory = useQuery({
    queryKey: ['user-directory', tokens.generation(), user?.activeRole, page, role, accountType, status, search, registeredFrom, registeredTo, verified, sort],
    enabled: secureOrigin && (user?.activeRole === 'ADMIN' || user?.activeRole === 'SUPER_ADMIN'),
    queryFn: ({ signal }) => userDirectoryService.getUsers({ page, size: 20, role: role || undefined, accountType: accountType || undefined, status: status || undefined,
      search: search || undefined, registeredFrom: registeredFrom || undefined, registeredTo: registeredTo || undefined,
      verified: verified ? verified as 'true' | 'false' : undefined, sort }, signal),
    retry: false,
    gcTime: 0,
  })

  if ((directory.error as ApiError | null)?.status === 401) return <Navigate to="/login" replace />

  return (
    <section className="space-y-6" aria-labelledby="user-directory-heading">
      <div>
        <h2 id="user-directory-heading" className="text-3xl font-bold tracking-tight">All users</h2>
        <p className="mt-2 text-sm text-[#66576f]">Browse registered staff and public accounts.</p>
      </div>
      <Card className="!border-[#e0d2eb] !bg-white">
        {!secureOrigin ? <p role="alert">The user directory requires an HTTPS API origin.</p> : <>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-semibold">Role
              <select className="mt-1 w-full rounded-lg border border-[#d6cbe0] p-2" value={role} onChange={event => { setRole(event.target.value); setPage(1) }}>
                <option value="">All roles</option>
                {roles.map(value => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Account type
              <select className="mt-1 w-full rounded-lg border border-[#d6cbe0] p-2" value={accountType} onChange={event => { setAccountType(event.target.value); setPage(1) }}>
                <option value="">All types</option><option value="PUBLIC">Public</option><option value="STAFF">Staff</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Status
              <select className="mt-1 w-full rounded-lg border border-[#d6cbe0] p-2" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
                <option value="">All statuses</option><option value="PENDING">Pending</option><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="DISABLED">Disabled</option>
              </select>
            </label>
          </div>
          <form className="mt-3 flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); setPage(1); setSearch(draft.trim()) }}>
            <label className="text-sm font-semibold">Search name or email<input className="mt-1 block rounded-lg border p-2" value={draft} onChange={event => setDraft(event.target.value)} minLength={2} maxLength={120} /></label>
            <Button type="submit">Search</Button>
          </form>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <label className="text-sm font-semibold">Registered from<input type="date" className="mt-1 block w-full rounded-lg border p-2" value={registeredFrom} onChange={event => { setRegisteredFrom(event.target.value); setPage(1) }} /></label>
            <label className="text-sm font-semibold">Registered to<input type="date" className="mt-1 block w-full rounded-lg border p-2" value={registeredTo} onChange={event => { setRegisteredTo(event.target.value); setPage(1) }} /></label>
            <label className="text-sm font-semibold">Email verified<select className="mt-1 block w-full rounded-lg border p-2" value={verified} onChange={event => { setVerified(event.target.value); setPage(1) }}><option value="">Any</option><option value="true">Yes</option><option value="false">No</option></select></label>
            <label className="text-sm font-semibold">Sort<select className="mt-1 block w-full rounded-lg border p-2" value={sort} onChange={event => { setSort(event.target.value as typeof sort); setPage(1) }}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option></select></label>
          </div>
          {directory.isPending ? <p className="mt-5" role="status">Loading users...</p> : directory.error ? <div className="mt-5" role="alert">
            <p>{directoryError(directory.error as ApiError)}</p>
            {(directory.error as ApiError).requestId && <p className="text-xs">Request ID {(directory.error as ApiError).requestId}</p>}
            <Button className="mt-3" type="button" onClick={() => void directory.refetch()}>Retry</Button>
          </div> : <>
            <p className="mt-5 text-sm text-[#66576f]">{directory.data.total} accounts</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-[#e0d2eb]"><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Type</th><th className="p-3">Roles</th><th className="p-3">Status</th></tr></thead>
                <tbody>{directory.data.items.map(account => <tr key={account.id} className="border-b border-[#eee8f2]">
                  <td className="p-3">{account.displayName}</td><td className="p-3">{account.email}</td><td className="p-3">{account.accountType}</td><td className="p-3">{account.roles.join(', ') || 'None'}</td><td className="p-3">{account.status}</td>
                </tr>)}</tbody>
              </table>
              {directory.data.items.length === 0 && <p className="p-4 text-sm">No accounts match these filters.</p>}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <Button type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</Button>
              <span className="text-sm">Page {page}</span>
              <Button type="button" disabled={!directory.data.hasMore} onClick={() => setPage(value => value + 1)}>Next</Button>
            </div>
          </>}
        </>}
      </Card>
    </section>
  )
}
