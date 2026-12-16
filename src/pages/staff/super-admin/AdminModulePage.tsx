import { useWorkspace } from '../../../features/workspace/workspace'
import { Link, useParams } from 'react-router-dom'
import { LockKeyhole } from 'lucide-react'
import { Card } from '../../../components/ui'
import { getAdminModule } from '../../../features/super-admin/capabilities'

export default function AdminModulePage() {
  const { home } = useWorkspace()
  const { slug = '' } = useParams()
  const module = getAdminModule(slug)
  if (!module) return <Card><h2 className="text-xl font-bold">Module unavailable</h2><Link className="mt-4 inline-block text-[#592e9d] underline" to={home}>Return to dashboard</Link></Card>
  return <div className="space-y-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#735d82]">{module.group} · {module.priority}</p><h2 className="mt-2 text-3xl font-bold tracking-tight">{module.title}</h2><p className="mt-2 max-w-3xl text-[#66576f]">{module.description}</p></div><span className="rounded-full border border-[#d8c5e7] bg-[#f3e9fa] px-3 py-1 text-xs font-bold text-[#633b89]">Backend pending</span></div>
    <Card className="!border-[#e0d2eb] !bg-white"><div className="flex items-start gap-3"><LockKeyhole className="mt-0.5 shrink-0 text-[#592e9d]" size={21} /><div><h3 className="font-bold">Authorized admin API required</h3><p className="mt-1 text-sm leading-6 text-[#66576f]">This screen does not read another user’s data or send management requests. The mounted `/me` and organization member APIs cannot be used for cross-account administration.</p></div></div></Card>
    <Card className="overflow-hidden !border-[#e0d2eb] !bg-white !p-0"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eadff2] px-5 py-4"><h3 className="font-bold">Directory preview</h3><div className="flex gap-2"><input aria-label={`Search ${module.title}`} placeholder="Search unavailable" disabled className="max-w-44 rounded-lg border border-[#d8c5e7] bg-[#f6f1fa] px-3 py-2 text-sm" /><button type="button" disabled className="rounded-lg bg-[#e8ddf1] px-4 py-2 text-sm font-semibold text-[#756783]">Add new</button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[#f8f3fb] text-[#675675]"><tr>{module.columns.map(column => <th key={column} scope="col" className="px-5 py-3 font-semibold">{column}</th>)}</tr></thead><tbody><tr><td colSpan={module.columns.length} className="px-5 py-12 text-center text-[#766681]">No records can be loaded until a documented, authorized list endpoint is available.</td></tr></tbody></table></div></Card>
    <Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Planned controls</h3><p className="mt-1 text-sm text-[#66576f]">These actions will be enabled only after contract, permission, resource scope and audit requirements are confirmed.</p><div className="mt-4 flex flex-wrap gap-2">{module.actions.map(action => <span key={action} className="rounded-lg border border-[#e2d6eb] bg-[#f8f5fa] px-3 py-1.5 text-xs font-medium text-[#766681]" aria-label={`${action} unavailable`}>{action}</span>)}</div></Card>
  </div>
}
