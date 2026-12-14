import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, ChevronLeft, ChevronRight, LogOut, Menu, X, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { notificationsApi } from '../../api/endpoints'
import logo from '../../assets/images/homepage/logo.webp'
import { useAuth } from '../../features/auth/useAuth'
import { errorMessage, record } from '../../lib/data'

export type StaffLink = { to: string; label: string; icon?: LucideIcon; end?: boolean }
export type StaffGroup = { group: string; items: readonly { slug: string; title: string }[] }
type Props = { base: string; workspace: string; role: string; links: readonly StaffLink[]; groups: readonly StaffGroup[]; moduleTitle: (slug: string) => string | undefined }

export default function StaffWorkspaceLayout({ base, workspace, role, links, groups, moduleTitle }: Props) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const unread = useQuery({ queryKey: ['staff-own-unread', user?.id], queryFn: notificationsApi.unreadCount })
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const count = typeof unread.data === 'number' ? unread.data : record(unread.data).count
  const title = links.find(link => link.to === pathname)?.label ?? moduleTitle(pathname.split('/').at(-1) ?? '') ?? workspace
  function navLink({ to, label, end, icon: Icon }: StaffLink) {
    return <NavLink key={to} to={to} end={end} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-[#c7acff] ${isActive ? 'bg-[#c7acff] font-semibold text-[#241539]' : 'text-[#d4c5e1] hover:bg-white/10 hover:text-white'}`}>{Icon ? <Icon size={18} /> : <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}<span className={collapsed ? 'lg:sr-only' : ''}>{label}</span></NavLink>
  }
  return <div className="min-h-screen bg-[#f7f2fb] text-[#24152d]">
    {mobileOpen && <button type="button" className="fixed inset-0 z-40 bg-[#100b19]/70 lg:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside aria-label={`${workspace} navigation`} className={`${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible'} ${collapsed ? 'lg:w-20' : 'lg:w-72'} fixed inset-y-0 left-0 z-50 flex w-72 flex-col overflow-y-auto border-r border-[#d6baf4]/20 bg-[#15101e] text-[#f8f4fd] transition-[transform,width] lg:translate-x-0`}>
      <div className="flex h-20 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5"><Link to="/" className={`home-logo !w-40 ${collapsed ? 'lg:hidden' : ''}`} aria-label="Collabs Moves 365 home"><img src={logo} alt="Collabs Moves 365" /></Link><button type="button" className="rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#c7acff] lg:hidden" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X size={20} /></button><button type="button" className="hidden rounded-lg p-2 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#c7acff] lg:inline-flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button></div>
      <div className="px-4 pb-8 pt-5"><p className="px-3 text-[11px] font-bold uppercase tracking-[.16em] text-[#c7acff]">{collapsed ? role.slice(0, 2) : `${workspace} workspace`}</p><nav className="mt-4 space-y-5" aria-label="Workspace sections"><div className="space-y-1">{links.slice(0, 3).map(navLink)}</div>{groups.map(group => <div key={group.group}><h2 className={`px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9c89ac] ${collapsed ? 'lg:sr-only' : ''}`}>{group.group} · Pending</h2><div className="mt-2 space-y-1">{group.items.map(item => navLink({ to: `${base}/modules/${item.slug}`, label: item.title }))}</div></div>)}<div><h2 className={`px-3 text-[10px] font-bold uppercase tracking-[.16em] text-[#9c89ac] ${collapsed ? 'lg:sr-only' : ''}`}>Account</h2><div className="mt-2 space-y-1">{links.slice(3).map(navLink)}</div></div></nav></div>
    </aside>
    <div className={collapsed ? 'lg:pl-20' : 'lg:pl-72'}><header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-[#e1d5ec] bg-[#fbf8ff]/95 px-5 backdrop-blur lg:px-8"><div className="flex min-w-0 items-center gap-3"><button type="button" className="rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d] lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu size={22} /></button><div><p className="text-xs font-semibold uppercase tracking-wider text-[#715784]">{workspace} / {title}</p><h1 className="truncate text-xl font-bold tracking-tight">{title}</h1></div></div><div className="flex items-center gap-2 sm:gap-4"><span className="hidden rounded-full bg-[#eee1fa] px-3 py-1 text-xs font-bold text-[#592e9d] md:inline">{role}</span><Link to={`${base}/notifications`} className="relative rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d]" aria-label={typeof count === 'number' ? `My notifications, ${count} unread` : 'My notifications'}><Bell size={20} />{typeof count === 'number' && count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#592e9d] px-1.5 text-[10px] font-bold text-white">{count > 99 ? '99+' : count}</span>}</Link><Link to={`${base}/settings`} className="hidden max-w-40 truncate text-sm font-medium text-[#5f4d6c] sm:block" title={user?.email}>{user?.displayName || user?.email || 'Account'}</Link><button type="button" className="rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d]" title="Sign out" aria-label="Sign out" onClick={() => logout().catch(error => toast.error(errorMessage(error)))}><LogOut size={20} /></button></div></header><main className="mx-auto w-full max-w-[1600px] px-5 py-7 lg:px-8 lg:py-9"><Outlet /></main></div>
  </div>
}
