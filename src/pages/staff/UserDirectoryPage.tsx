import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import type { ApiError } from '../../api/client'
import { Button, Card } from '../../components/ui'
import { USER_ROLES, isUserRole } from '../../constants/roles'
import { useAuth } from '../../features/auth/useAuth'
import { directoryCategories, isDirectoryStaff } from '../../features/user-directory/directory-categories'
import { secureDirectoryOrigin } from '../../features/user-directory/directory-api'
import { directoryPageSize, userDirectoryOptions } from '../../features/user-directory/directory-queries'
import type { DirectoryUser, UserDirectoryFilters } from '../../features/user-directory/user-directory-service'

const columns = ['Name', 'Email', 'Account type', 'Roles', 'Status', 'Email verified', 'Registered', 'Actions']
const selectClass = 'mt-1 block w-full rounded-lg border border-[#d6cbe0] p-2'
const statuses = ['PENDING', 'ACTIVE', 'SUSPENDED', 'DISABLED']

function displayCode(code: string) {
  return code.toLowerCase().split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
}

function accountName(account: DirectoryUser) {
  return account.displayName?.trim() || 'Unnamed account'
}

function directoryError(error: ApiError) {
  switch (error.status) {
    case 403: return 'You do not have permission to view this directory.'
    case 404: return 'The directory endpoint could not be found.'
    case 429: return 'Too many requests. Wait before trying again.'
    default: return error.message
  }
}

function AccountDetails({ account, onClose }: { account: DirectoryUser; onClose: () => void }) {
  const drawer = useRef<HTMLDialogElement>(null)
  useEffect(() => { drawer.current?.showModal() }, [])
  const fields = [
    ['Account ID', account.id],
    ['Email', account.email],
    ['Account type', displayCode(account.accountType)],
    ['Status', displayCode(account.status)],
    ['Email verification', account.emailVerified ? 'Verified' : 'Not verified'],
    ['Registered', new Date(account.createdAt).toLocaleString()],
    ['Assigned roles', account.roles.map(displayCode).join(', ') || 'None'],
  ]
  return (
    <dialog ref={drawer} onClose={onClose} aria-labelledby="account-details-heading"
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md overflow-auto bg-white p-6 text-[#24152d] shadow-xl backdrop:bg-[#24152d]/40">
      <form method="dialog" className="flex items-start justify-between gap-4">
        <h2 id="account-details-heading" className="text-xl font-bold break-words">{accountName(account)}</h2>
        <Button type="submit">Close</Button>
      </form>
      <dl className="mt-5 divide-y divide-[#eee8f2] text-sm">
        {fields.map(([label, value]) => <div className="py-3" key={label}>
          <dt className="font-semibold">{label}</dt>
          <dd className="mt-1 break-words">{value}</dd>
        </div>)}
      </dl>
    </dialog>
  )
}

function AccountRoles({ roles }: { roles: string[] }) {
  const visible = roles.slice(0, 2)
  const more = roles.slice(2)
  if (!visible.length) return 'None'
  return <div className="flex flex-wrap items-start gap-1">
    {visible.map(role => <span key={role} className="rounded-full bg-[#f1e8fa] px-2 py-1 text-xs whitespace-nowrap">{displayCode(role)}</span>)}
    {more.length > 0 && <details className="text-xs">
      <summary className="cursor-pointer rounded px-1 py-1 font-semibold text-[#592e9d]">+{more.length} more<span className="sr-only"> roles</span></summary>
      <ul className="space-y-1 px-1 py-1">{more.map(role => <li key={role}>{displayCode(role)}</li>)}</ul>
    </details>}
  </div>
}

export default function UserDirectoryPage({ category = 'users' }: { category?: keyof typeof directoryCategories }) {
  const { user } = useAuth()
  const entry = directoryCategories[category]
  const secureOrigin = secureDirectoryOrigin()
  const fixedRole = 'role' in entry ? entry.role : undefined
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(directoryPageSize)
  const [role, setRole] = useState<UserDirectoryFilters['role']>()
  const [accountType, setAccountType] = useState<UserDirectoryFilters['accountType']>()
  const [status, setStatus] = useState('')
  const [selectedId, setSelectedId] = useState<string>()
  const query = useQuery(userDirectoryOptions(user, { page, size, role: fixedRole ?? role, accountType, status: status || undefined }))
  const error = query.error as ApiError | null
  const directory = query.data
  const selected = !error ? directory?.items.find(account => account.id === selectedId) : undefined
  const canRetry = error && (error.status === undefined || error.status >= 500)

  if (!isDirectoryStaff(user?.activeRole)) return <Navigate to="/forbidden" replace />
  if (error?.status === 401) return <Navigate to="/login" replace />

  return (
    <section className="space-y-6" aria-labelledby="user-directory-heading">
      <div>
        <h2 id="user-directory-heading" className="text-3xl font-bold tracking-tight">{secureOrigin ? entry.title : 'User directory unavailable'}</h2>
        <p className="mt-2 text-sm text-[#66576f]">
          {fixedRole ? `Registered accounts assigned the ${displayCode(fixedRole)} role.` : 'Browse registered staff and public accounts.'}
        </p>
      </div>
      <Card className="!border-[#e0d2eb] !bg-white">
        {!secureOrigin ? <p role="alert">The user directory requires an HTTPS API origin.</p> : <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {!fixedRole && <label className="text-sm font-semibold">Role
              <select className={selectClass} value={role ?? ''} onChange={event => {
                const value = event.target.value
                setRole(isUserRole(value) ? value : undefined)
                setPage(1)
              }}>
                <option value="">All roles</option>
                {USER_ROLES.map(value => <option key={value} value={value}>{displayCode(value)}</option>)}
              </select>
            </label>}
            <label className="text-sm font-semibold">Account type
              <select className={selectClass} value={accountType ?? ''} onChange={event => {
                const value = event.target.value
                setAccountType(value === 'PUBLIC' || value === 'STAFF' ? value : undefined)
                setPage(1)
              }}>
                <option value="">All types</option><option value="PUBLIC">Public</option><option value="STAFF">Staff</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Status
              <select className={selectClass} value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
                <option value="">All statuses</option>
                {statuses.map(value => <option key={value} value={value}>{displayCode(value)}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Page size
              <select className={selectClass} value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1) }}>
                {[10, 20, 50].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          </div>

          {query.isPending ? <div className="mt-5" role="status">
            <span className="sr-only">Loading accounts…</span>
            <div aria-hidden="true" className="space-y-2 motion-safe:animate-pulse">
              {[1, 2, 3, 4, 5].map(row => <div key={row} className="grid grid-cols-4 gap-4 rounded-lg border border-[#eee8f2] p-3">
                {['name', 'email', 'roles', 'status'].map(column => <div key={column} className="h-3 rounded bg-[#eee8f2]" />)}
              </div>)}
            </div>
          </div> : error ? <div className="mt-5" role="alert">
            <p>{directoryError(error)}</p>
            {error.requestId && <p className="text-xs">Request ID {error.requestId}</p>}
            {canRetry && <Button className="mt-3" type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>Retry</Button>}
          </div> : directory && <>
            <p className="mt-5 text-sm text-[#66576f]">{directory.total} {directory.total === 1 ? 'account' : 'accounts'}</p>
            {directory.items.length ? <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-[#e0d2eb]">
                  {columns.map(column => <th key={column} scope="col" className="p-3 whitespace-nowrap">{column}</th>)}
                </tr></thead>
                <tbody>{directory.items.map(account => <tr key={account.id} className="border-b border-[#eee8f2]">
                  <td className="p-3 font-medium">{accountName(account)}</td>
                  <td className="p-3">{account.email}</td>
                  <td className="p-3">{displayCode(account.accountType)}</td>
                  <td className="min-w-44 p-3"><AccountRoles roles={account.roles} /></td>
                  <td className="p-3">{displayCode(account.status)}</td>
                  <td className="p-3">{account.emailVerified ? 'Verified' : 'Not verified'}</td>
                  <td className="p-3 whitespace-nowrap">{new Date(account.createdAt).toLocaleDateString()}</td>
                  <td className="p-3"><button type="button" className="font-semibold whitespace-nowrap text-[#592e9d] underline"
                    aria-label={`View account for ${accountName(account)}`} onClick={() => setSelectedId(account.id)}>View account</button></td>
                </tr>)}</tbody>
              </table>
            </div> : <p className="py-4 text-sm">No accounts found in this category.</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3" aria-label="Directory pagination">
              <Button type="button" disabled={directory.page <= 1} onClick={() => setPage(directory.page - 1)}>Previous</Button>
              <span className="text-sm">Page {directory.page} · {directory.size} per page</span>
              <Button type="button" disabled={!directory.hasMore} onClick={() => setPage(directory.page + 1)}>Next</Button>
            </div>
          </>}
        </>}
      </Card>
      {selected && <AccountDetails account={selected} onClose={() => setSelectedId(undefined)} />}
    </section>
  )
}
