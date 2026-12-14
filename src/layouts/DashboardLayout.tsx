import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '../features/auth/useAuth'
import { rolePath, type UserRole } from '../constants/roles'
import { errorMessage } from '../lib/data'

const navBase =
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition'
export default function DashboardLayout() {
  const { user, logout, switchRole } = useAuth()
  const [open, setOpen] = useState(false)
  if (!user) return null
  const home = rolePath[user.activeRole]
  const role = user.activeRole
  const links = [
    { to: home, label: 'Overview', icon: LayoutDashboard },
    ...(role === 'INFLUENCER' || role === 'INDIVIDUAL'
      ? [{ to: `${home}/profile`, label: 'Profile', icon: UserRound }]
      : []),
    ...(role === 'BRAND' || role === 'COMPANY' || role === 'BRAND_MANAGER'
      ? [
          {
            to: `${home}/organizations`,
            label: 'Organizations',
            icon: UserRound,
          },
        ]
      : []),
    { to: `${home}/notifications`, label: 'Notifications', icon: Bell },
    { to: `${home}/settings`, label: 'Settings', icon: Settings },
  ]
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            className="lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X /> : <Menu />}
          </button>
          <Link to={home} className="text-lg font-black tracking-tight">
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
            title="Sign out"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl">
        <aside
          className={`${open ? 'block' : 'hidden'} fixed inset-x-0 top-16 z-20 border-b border-slate-200 bg-white p-4 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r`}
        >
          <p className="px-3 pb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
            {role.replaceAll('_', ' ')}
          </p>
          <nav className="space-y-1">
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
                onChange={(event) =>
                  switchRole(event.target.value as UserRole).catch((error) =>
                    toast.error(errorMessage(error)),
                  )
                }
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
        <main className="min-w-0 flex-1 px-5 py-8 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
