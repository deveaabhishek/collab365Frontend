import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ArrowRight, Shield, ShieldCheck, UserRound } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { PreviewWorkspaceContext } from '../workspace/workspace'
import { createPreviewApi } from './preview-api'
import { previewRoles, type PreviewRole } from './preview-roles'

const icons = { TEAM_MEMBER: UserRound, ADMIN: Shield, SUPER_ADMIN: ShieldCheck }
const roleIds = Object.keys(previewRoles) as PreviewRole[]

function PreviewChooser() {
  return (
    <main className="min-h-screen bg-[#f7f2fb] px-5 py-12 text-[#24152d] sm:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="rounded-3xl bg-[#21162f] px-6 py-9 text-white sm:px-10 sm:py-12">
          <Link to="/login" className="text-sm font-semibold text-violet-200 hover:underline">Back to sign-in</Link>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">Staff workspace preview</h1>
          <p className="mt-3 max-w-xl text-violet-100">Choose a workspace to explore with sample data while the backend is offline.</p>
        </header>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {roleIds.map((role) => {
            const { label, path, description } = previewRoles[role]
            const Icon = icons[role]
            return (
              <Link key={role} to={path} className="group rounded-2xl border border-violet-200 bg-white p-6 shadow-sm transition hover:border-violet-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-violet-700">
                <div className="flex items-center justify-between">
                  <Icon size={24} className="text-violet-700" aria-hidden="true" />
                  <ArrowRight size={18} className="text-violet-600 transition group-hover:translate-x-1" aria-hidden="true" />
                </div>
                <h2 className="mt-5 text-xl font-semibold">{label}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </Link>
            )
          })}
        </div>
      </div>
    </main>
  )
}

function PreviewWorkspace({ role }: { role: PreviewRole }) {
  const navigate = useNavigate()
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  }))
  const [{ api, user }] = useState(() => createPreviewApi(role))

  return (
    <QueryClientProvider client={queryClient}>
      <PreviewWorkspaceContext.Provider value={{
        api,
        user,
        home: previewRoles[role].path,
        exit: () => navigate('/login'),
        controls: (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-200 bg-white px-4 py-3 text-sm text-violet-950">
            <p><strong>Offline preview</strong> · Sample changes reset when you leave this workspace.</p>
            <label className="flex items-center gap-2 font-semibold">
              Preview role
              <select
                className="rounded-lg border border-violet-200 bg-violet-50 px-2 py-1.5"
                value={role}
                onChange={(event) => navigate(previewRoles[event.target.value as PreviewRole].path)}
              >
                {roleIds.map((item) => <option key={item} value={item}>{previewRoles[item].label}</option>)}
              </select>
            </label>
          </div>
        ),
      }}>
        <Outlet />
      </PreviewWorkspaceContext.Provider>
    </QueryClientProvider>
  )
}

export default function PreviewLayout({ role }: { role?: PreviewRole }) {
  return role ? <PreviewWorkspace key={role} role={role} /> : <PreviewChooser />
}
