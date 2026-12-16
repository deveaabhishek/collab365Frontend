import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight, LogOut, Menu, UserRound, X } from 'lucide-react'
import logo from '../../assets/images/homepage/logo.webp'
import SidebarNavigation from './SidebarNavigation'
import type { Badge, ResolvedNavigationNode } from './navigation-model'
import type { BadgeKey } from './staff-routes'
import './staff-sidebar.css'

const sidebarId = 'staff-sidebar'

function subscribeViewport(onChange: () => void) {
  const queries = ['(min-width: 48rem)', '(min-width: 64rem)'].map((query) => window.matchMedia(query))
  queries.forEach((query) => query.addEventListener('change', onChange))
  return () => queries.forEach((query) => query.removeEventListener('change', onChange))
}

function getViewport() {
  if (window.matchMedia('(min-width: 64rem)').matches) return 'desktop'
  return window.matchMedia('(min-width: 48rem)').matches ? 'tablet' : 'mobile'
}

type Props = {
  workspace: string
  base: string
  nodes: ResolvedNavigationNode[]
  activePath: ResolvedNavigationNode[]
  badges: Partial<Record<BadgeKey, Badge>>
  accountName: string
  accountHref?: string
  logoutLabel: string
  onLogout: () => void
  children: (menuButton: ReactNode) => ReactNode
}

export default function StaffSidebar({ workspace, base, nodes, activePath, badges, accountName, accountHref, logoutLabel, onLogout, children }: Props) {
  const { key, pathname } = useLocation()
  const viewport = useSyncExternalStore(subscribeViewport, getViewport)
  const [drawerLocation, setDrawerLocation] = useState<string>()
  const [collapseChoice, setCollapseChoice] = useState<boolean>()
  if (drawerLocation !== undefined && (viewport !== 'mobile' || drawerLocation !== key)) {
    setDrawerLocation(undefined)
  }
  const mobileOpen = viewport === 'mobile' && drawerLocation === key
  const collapsed = viewport !== 'mobile' && (collapseChoice ?? viewport === 'tablet')
  const opener = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!mobileOpen) return
    const trigger = opener.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusFrame = window.requestAnimationFrame(() => closeButton.current?.focus())
    return () => {
      window.cancelAnimationFrame(focusFrame)
      document.body.style.overflow = previousOverflow
      if (trigger?.getClientRects().length) trigger.focus()
    }
  }, [mobileOpen])

  function handleDrawerKeys(event: KeyboardEvent<HTMLElement>) {
    if (!mobileOpen) return
    if (event.key === 'Escape') {
      event.preventDefault()
      setDrawerLocation(undefined)
    }
    if (event.key !== 'Tab') return
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
      .filter((control) => control.getClientRects().length > 0 && !control.closest('[inert]'))
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  return (
    <div className="sa-workspace min-h-screen bg-[#f7f2fb] text-[#24152d]" data-collapsed={collapsed}>
      {mobileOpen && <div className="sa-backdrop" aria-hidden="true" onClick={() => setDrawerLocation(undefined)} />}
      <div
        id={sidebarId}
        className="sa-sidebar"
        data-open={mobileOpen}
        role={mobileOpen ? 'dialog' : 'complementary'}
        aria-modal={mobileOpen || undefined}
        aria-label={`${workspace} navigation`}
        inert={viewport === 'mobile' && !mobileOpen}
        onKeyDown={handleDrawerKeys}
      >
        <div className="sa-brand">
          <Link to="/" className="home-logo sa-brand-logo" aria-label="Collabs Moves 365 home">
            <img src={logo} alt="Collabs Moves 365" />
          </Link>
          <button ref={closeButton} type="button" className="sa-icon-button sa-drawer-close" aria-label="Close menu" onClick={() => setDrawerLocation(undefined)}>
            <X size={20} aria-hidden="true" />
          </button>
          <button type="button" className="sa-icon-button sa-collapse" aria-controls={sidebarId} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapseChoice(!collapsed)}>
            {collapsed ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
          </button>
        </div>
        <div className="sa-workspace-label">{workspace} workspace</div>
        <SidebarNavigation
          base={base} nodes={nodes} activePath={activePath} pathname={pathname}
          collapsed={collapsed} mobileOpen={mobileOpen} openCategory={() => setCollapseChoice(false)}
          badges={badges}
        />
        <div className="sa-footer">
          {accountHref ? <Link className="sa-row sa-account" to={accountHref} title="Account and sessions" aria-label={`Account settings for ${accountName}`}>
            <UserRound className="sa-icon" size={19} aria-hidden="true" />
            <span className="sa-label">{accountName}</span>
          </Link> : <span className="sa-row sa-account"><span className="sa-label">{accountName}</span></span>}
          <button type="button" className="sa-icon-button" aria-label={logoutLabel} title={logoutLabel} onClick={onLogout}>
            <LogOut size={19} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="sa-content" inert={mobileOpen}>
        {children(
          <button ref={opener} type="button" className="rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d] md:hidden" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={mobileOpen} aria-controls={sidebarId} onClick={() => setDrawerLocation(key)}>
            <Menu size={22} aria-hidden="true" />
          </button>,
        )}
      </div>
    </div>
  )
}
