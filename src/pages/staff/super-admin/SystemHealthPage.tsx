import { useQuery } from '@tanstack/react-query'
import { useWorkspace, useWorkspaceApi } from '../../../features/workspace/workspace'
import { Card } from '../../../components/ui'
import { errorMessage } from '../../../lib/data'

const probes = [
  { label: 'API health', path: '/health', check: 'health' },
  { label: 'Liveness', path: '/health/live', check: 'live' },
  { label: 'Readiness', path: '/health/ready', check: 'ready' },
] as const

function Probe({ label, path, check }: (typeof probes)[number]) {
  const { healthApi } = useWorkspaceApi()
  const { preview } = useWorkspace()
  const query = useQuery({ queryKey: ['admin-health', path], queryFn: healthApi[check], retry: false, refetchInterval: preview ? false : 30000 })
  return <Card className="!border-[#e0d2eb] !bg-white"><p className="text-xs font-bold uppercase tracking-wider text-[#766681]">{path}</p><h3 className="mt-2 text-lg font-bold">{label}</h3><p className={`mt-4 text-sm font-bold ${query.isSuccess ? 'text-emerald-700' : query.isError ? 'text-red-700' : 'text-[#715784]'}`}>{query.isLoading ? 'Checking…' : query.isSuccess ? 'Available' : 'Unavailable'}</p>{query.isError && <p className="mt-2 text-xs text-[#766681]">{errorMessage(query.error)}</p>}<button type="button" className="mt-5 text-sm font-bold text-[#592e9d] hover:underline" onClick={() => query.refetch()}>Check again</button></Card>
}

export default function SystemHealthPage() {
  const { preview } = useWorkspace()
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">System health</h2><p className="mt-2 max-w-2xl text-[#66576f]">{preview ? 'Sample responses for the three documented health endpoints.' : 'Live responses from the three documented health endpoints. Readiness can report unavailable when a required dependency is down.'}</p></div><div className="grid gap-4 md:grid-cols-3">{probes.map(probe => <Probe key={probe.path} {...probe} />)}</div><Card className="!border-[#e0d2eb] !bg-white"><h3 className="font-bold">Scope of this check</h3><p className="mt-2 text-sm text-[#66576f]">This page does not have a detailed infrastructure contract. CPU, memory, database table counts and service internals are not reported by the documented endpoints.</p></Card></div>
}
