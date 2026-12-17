import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Bell,
  Building2,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  LifeBuoy,
  Menu,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { hasOrganizations, hasProfile, useWorkspace } from '../features/workspace/workspace'
import type { UserRole } from '../constants/roles'
import { errorMessage } from '../lib/data'
import NotificationMenu from '../features/workspace/NotificationMenu'

const navBase =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition'
export default function DashboardLayout() {
  const { user, home, logout, switchRole } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  if (!user) return null
  const role = user.activeRole
  const links = [
    { to: home, label: 'Overview', icon: LayoutDashboard },
    ...(hasProfile(role)
      ? [{ to: `${home}/profile`, label: 'Profile', icon: UserRound }]
      : []),
    ...(hasOrganizations(role)
      ? [
          {
            to: `${home}/organizations`,
            label: 'Organizations',
            icon: Building2,
          },
        ]
      : []),
    { to: `${home}/notifications`, label: 'Notifications', icon: Bell },
    { to: `${home}/onboarding`, label: 'Onboarding', icon: CheckCircle2 },
    { to: `${home}/support`, label: 'Support', icon: LifeBuoy },
    { to: `${home}/verification`, label: 'Verification', icon: ShieldCheck },
    { to: `${home}/settings`, label: 'Settings', icon: Settings },
  ]
  return (
    <div className="min-h-screen bg-[#f7f7fc] text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 lg:px-8">
        <div className="flex items-center gap-3">
          <NotificationMenu home={home} />
          <button
            className="lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls="workspace-navigation"
          >
            {open ? <X /> : <Menu />}
          </button>
          <Link to={home} className="text-base font-black tracking-tight sm:text-lg">
            Collabs Moves <span className="text-violet-600">365</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-slate-600 sm:block">
            {user.displayName || user.email}
          </span>
          <button
            onClick={() =>
              logout().catch((error) => toast.error(errorMessage(error)))
            }
            className="rounded-lg p-2 hover:bg-slate-100"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px]">
        <aside
          id="workspace-navigation"
          className={`${open ? 'block' : 'hidden'} fixed inset-x-0 top-16 z-20 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-slate-200 bg-white p-4 lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-5`}
        >
          <p className="px-3 pb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
            {role.replaceAll('_', ' ')}
          </p>
          <nav aria-label="Workspace" className="space-y-1">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                onClick={() => setOpen(false)}
                key={to}
                to={to}
                end={to === home}
                className={({ isActive }) =>
                  `${navBase} ${isActive ? 'bg-violet-50 text-violet-700' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          {(user.roles?.length ?? 0) > 1 && (
            <div className="mt-8 border-t pt-5">
              <label
                className="px-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                htmlFor="role-switch"
              >
                Switch role
              </label>
              <select
                id="role-switch"
                value={role}
                disabled={switching}
                onChange={async (event) => {
                  const selected = event.currentTarget.value as UserRole
                  setSwitching(true)
                  try {
                    await switchRole(selected)
                    setOpen(false)
                  } catch (error) {
                    toast.error(errorMessage(error))
                  } finally {
                    setSwitching(false)
                  }
                }}
                className="mt-2 w-full rounded-xl border border-slate-300 p-2 text-sm"
              >
                {user.roles?.map((assigned) => (
                  <option key={assigned} value={assigned}>
                    {assigned.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          )}
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-7 lg:px-10 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
