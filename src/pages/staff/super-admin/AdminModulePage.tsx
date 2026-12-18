import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useWorkspace } from '../../../features/workspace/workspace'
import { Link, useParams } from 'react-router-dom'
import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'
import { Card } from '../../../components/ui'
import { getAdminModule } from '../../../features/super-admin/capabilities'
import { userDirectoryService } from '../../../features/user-directory/user-directory-service'
import { superAdminService } from '../../../features/super-admin/super-admin-service'
import { authApi } from '../../../api/endpoints'

const accountRoles: Record<string, string> = {
  influencers: 'INFLUENCER', brands: 'BRAND', companies: 'COMPANY',
  'influencer-managers': 'INFLUENCER_MANAGER', 'brand-managers': 'BRAND_MANAGER',
  individuals: 'INDIVIDUAL', administrators: 'ADMIN',
  'team-managers': 'TEAM_MANAGER', 'team-members': 'TEAM_MEMBER',
}

function AccountDirectory({ role }: { role: string }) {
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const query = useQuery({ queryKey: ['super-admin-directory', role, page, search],
    queryFn: ({ signal }) => userDirectoryService.getUsers({ role, page, size: 20, search: search || undefined }, signal), retry: false })
  return <Card className="!bg-white"><form className="mb-4 flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); setPage(1); setSearch(draft.trim()) }}>
    <label>Search name or email <input className="ml-2 rounded border p-2" value={draft} onChange={event => setDraft(event.target.value)} minLength={2} maxLength={120} /></label>
    <button type="submit">Search</button></form>{query.isPending ? <p role="status">Loading accounts...</p> : query.isError ?
    <p role="alert">Accounts could not be loaded. <button type="button" onClick={() => void query.refetch()}>Retry</button></p> : <>
      <p className="mb-3 text-sm">{query.data.total} accounts</p>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>
        <th className="p-2">Name</th><th className="p-2">Email</th><th className="p-2">Status</th><th className="p-2">Registered</th>
      </tr></thead><tbody>{query.data.items.map(account => <tr key={account.id} className="border-t">
        <td className="p-2">{account.displayName}</td><td className="p-2">{account.email}</td>
        <td className="p-2">{account.status}</td><td className="p-2">{new Date(account.createdAt).toLocaleDateString()}</td>
      </tr>)}</tbody></table></div>
      {query.data.items.length === 0 && <p>No accounts found.</p>}
      <div className="mt-4 flex items-center gap-3"><button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page}</span><button type="button" disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>Next</button></div>
    </>}</Card>
}

function GeneralSettings() {
  const query = useQuery({ queryKey: ['super-admin-platform-settings'], queryFn: ({ signal }) => superAdminService.settings(signal), retry: false })
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [reason, setReason] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const selected = query.data?.find(setting => setting.key === key)
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || busy || !window.confirm(`Update ${selected.key}?`)) return
    setBusy(true); setError(''); setSuccess('')
    try {
      await authApi.reauthenticate(password, code)
      const numeric = selected.key === 'reports.max_rows' || selected.key === 'privacy.export_ttl_hours'
      const parsed = numeric ? Number(value) : value
      if (numeric && (!Number.isSafeInteger(parsed) || Number(parsed) < 0)) throw new Error('Enter a valid whole number.')
      await superAdminService.updateSetting({ key: selected.key, value: parsed, expectedVersion: selected.version, reason })
      setPassword(''); setCode(''); setReason(''); setSuccess('Setting updated.')
      await query.refetch()
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Update failed.') }
    finally { setBusy(false) }
  }
  return <Card className="!bg-white">{query.isPending ? <p role="status">Loading settings...</p> : query.isError ?
    <p role="alert">Settings could not be loaded. <button type="button" onClick={() => void query.refetch()}>Retry</button></p> :
    query.data.length ? <dl className="divide-y">{query.data.map(setting => <div key={setting.key} className="py-3">
      <dt className="font-semibold">{setting.key}</dt><dd className="text-sm">{String(setting.value)}</dd>
      <dd className="text-xs text-[#66576f]">Version {setting.version}</dd></div>)}</dl> : <p>No platform settings have been configured.</p>}
    {query.isSuccess && <form className="mt-6 grid max-w-lg gap-3 border-t pt-5" onSubmit={event => void submit(event)}>
      <h3 className="font-semibold">Update an approved setting</h3>
      <label>Setting <select className="block w-full rounded border p-2" value={key} onChange={event => { const next = query.data.find(row => row.key === event.target.value); setKey(event.target.value); setValue(next ? String(next.value) : '') }} required>
        <option value="">Choose setting</option>{query.data.map(setting => <option key={setting.key} value={setting.key}>{setting.key}</option>)}
      </select></label>
      <label>Value <input className="block w-full rounded border p-2" value={value} onChange={event => setValue(event.target.value)} required /></label>
      <label>Reason <input className="block w-full rounded border p-2" value={reason} onChange={event => setReason(event.target.value)} minLength={10} required /></label>
      <label>Current password <input className="block w-full rounded border p-2" type="password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
      <label>Authenticator or recovery code <input className="block w-full rounded border p-2" value={code} onChange={event => setCode(event.target.value)} autoComplete="one-time-code" required /></label>
      <button type="submit" disabled={busy || !selected} className="rounded bg-[#592e9d] px-4 py-2 text-white disabled:opacity-50">{busy ? 'Saving...' : 'Save setting'}</button>
      {error && <p role="alert">{error}</p>}{success && <p role="status">{success}</p>}
    </form>}</Card>
}

export default function AdminModulePage() {
  const { home } = useWorkspace()
  const { slug = '' } = useParams()
  const module = getAdminModule(slug)
  if (!module) return <Card><h2 className="text-xl font-bold">Module unavailable</h2><Link className="mt-4 inline-block text-[#592e9d] underline" to={home}>Return to dashboard</Link></Card>
  return <div className="space-y-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#735d82]">{module.group} · {module.priority}</p><h2 className="mt-2 text-3xl font-bold tracking-tight">{module.title}</h2><p className="mt-2 max-w-3xl text-[#66576f]">{module.description}</p></div>
    {accountRoles[slug] ? <AccountDirectory key={slug} role={accountRoles[slug]} /> : slug === 'general-settings' ? <GeneralSettings /> :
      <StaffBackendPending workspace="admin" description="This deployment has no authorized Super Admin service for this module." />}
  </div>
}
