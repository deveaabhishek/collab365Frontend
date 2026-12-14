import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, Bell, ChevronLeft, ChevronRight, LogOut, Menu, Settings, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { notificationsApi } from '../../api/endpoints'
import { useAuth } from '../../features/auth/useAuth'
import { adminNavigation, getAdminModule } from '../../features/super-admin/capabilities'
import { errorMessage, record } from '../../lib/data'
import logo from '../../assets/images/homepage/logo.webp'

const base = '/staff/super-admin'
const fixedLinks = [
  { to: base, label: 'Dashboard', icon: Activity, end: true },
  { to: `${base}/roles`, label: 'Roles and permissions', icon: ShieldCheck, end: false },
  { to: `${base}/categories`, label: 'Categories', icon: Settings, end: false },
  { to: `${base}/health`, label: 'System health', icon: Activity, end: false },
  { to: `${base}/notifications`, label: 'My notifications', icon: Bell, end: false },
  { to: `${base}/settings`, label: 'My account and sessions', icon: Settings, end: false },
]

function currentTitle(pathname: string) {
  if (pathname === base) return 'Dashboard'
  const fixed = fixedLinks.find(link => link.to === pathname)
  if (fixed) return fixed.label
  return getAdminModule(pathname.split('/').at(-1) ?? '')?.title ?? 'Super Admin'
}

export default function SuperAdminLayout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const unread = useQuery({ queryKey: ['admin-own-unread'], queryFn: notificationsApi.unreadCount })
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const count = typeof unread.data === 'number' ? unread.data : record(unread.data).count
  return <div className="min-h-screen bg-[#f7f2fb] text-[#24152d]">
    {mobileOpen && <button type="button" className="fixed inset-0 z-40 bg-[#100b19]/70 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside aria-label="Super Admin navigation" className={`${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible'} ${collapsed ? 'lg:w-20' : 'lg:w-72'} fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-y-auto border-r border-[#d6baf4]/20 bg-[#15101e] text-[#f8f4fd] transition-[transform,width] lg:translate-x-0`}>
      <div className="flex h-20 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5">
        <Link to="/" className={`home-logo !w-40 ${collapsed ? 'lg:hidden' : ''}`} aria-label="Collabs Moves 365 home"><img src={logo} alt="Collabs Moves 365" /></Link>
        <button type="button" className="rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7acff] lg:hidden" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={20} /></button>
        <button type="button" className="hidden rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7acff] lg:inline-flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button>
      </div>
      <div className="px-4 pb-8 pt-5">
        <p className="px-3 text-[11px] font-bold uppercase tracking-[.16em] text-[#c7acff]">{collapsed ? 'SA' : 'Super Admin workspace'}</p>
        <nav className="mt-4 space-y-5" aria-label="Workspace sections">
          <div className="space-y-1">
            {fixedLinks.slice(0, 1).map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#c7acff] ${isActive ? 'bg-[#c7acff] text-[#241539]' : 'text-[#d4c5e1] hover:bg-white/10 hover:text-white'}`}><Icon size={18} /><span className={collapsed ? 'lg:sr-only' : ''}>{label}</span></NavLink>)}
          </div>
          {adminNavigation.map(group => <div key={group.group}><h2 className={`px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9c89ac] ${collapsed ? 'lg:sr-only' : ''}`}>{group.group}</h2><div className="mt-2 space-y-1">{group.items.map(item => <NavLink key={item.slug} to={`${base}/modules/${item.slug}`} title={item.title} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-9 items-center gap-3 rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#c7acff] ${isActive ? 'bg-[#c7acff] text-[#241539] font-semibold' : 'text-[#d4c5e1] hover:bg-white/10 hover:text-white'}`}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" /><span className={collapsed ? 'lg:sr-only' : ''}>{item.title}</span></NavLink>)}</div></div>)}
          <div><h2 className={`px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9c89ac] ${collapsed ? 'lg:sr-only' : ''}`}>Account and platform</h2><div className="mt-2 space-y-1">{fixedLinks.slice(1).map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#c7acff] ${isActive ? 'bg-[#c7acff] text-[#241539] font-semibold' : 'text-[#d4c5e1] hover:bg-white/10 hover:text-white'}`}><Icon size={18} /><span className={collapsed ? 'lg:sr-only' : ''}>{label}</span></NavLink>)}</div></div>
        </nav>
      </div>
    </aside>
    <div className={collapsed ? 'lg:pl-20' : 'lg:pl-72'}>
      <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-[#e1d5ec] bg-[#fbf8ff]/95 px-5 backdrop-blur lg:px-8">
        <div className="flex min-w-0 items-center gap-3"><button type="button" className="rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d] lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button><div><p className="text-xs font-semibold uppercase tracking-wider text-[#715784]">Super Admin / {currentTitle(pathname)}</p><h1 className="truncate text-xl font-bold tracking-tight text-[#24152d]">{currentTitle(pathname)}</h1></div></div>
        <div className="flex items-center gap-2 sm:gap-4"><Link to={`${base}/notifications`} className="relative rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d]" aria-label={typeof count === 'number' ? `My notifications, ${count} unread` : 'My notifications'}><Bell size={20} />{typeof count === 'number' && count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#592e9d] px-1.5 text-[10px] font-bold text-white">{count > 99 ? '99+' : count}</span>}</Link><Link to={`${base}/settings`} className="hidden max-w-40 truncate text-sm font-medium text-[#5f4d6c] sm:block" title={user?.email}>{user?.displayName || user?.email || 'Account'}</Link><button type="button" className="rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d]" title="Sign out" aria-label="Sign out" onClick={() => logout().catch(error => toast.error(errorMessage(error)))}><LogOut size={20} /></button></div>
      </header>
      <main className="mx-auto w-full max-w-[1600px] px-5 py-7 lg:px-8 lg:py-9"><Outlet /></main>
    </div>
  </div>
}
