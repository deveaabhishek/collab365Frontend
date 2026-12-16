import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronDown, Clock3, Folder } from 'lucide-react'
import { formatBadgeCount } from './navigation'
import type { Badge, ResolvedNavigationNode } from './navigation-model'
import { destinationHref, type BadgeKey } from './staff-routes'

type Props = {
  base: string
  nodes: ResolvedNavigationNode[]
  activePath: ResolvedNavigationNode[]
  pathname: string
  collapsed: boolean
  mobileOpen: boolean
  openCategory: () => void
  badges: Partial<Record<BadgeKey, Badge>>
}

type Accordion = { pathname: string; categoryId: string | null; subcategoryId: string | null }

function accordionForRoute(pathname: string, activePath: ResolvedNavigationNode[]): Accordion {
  const [category, subcategory] = activePath.filter((node) => node.children)
  return { pathname, categoryId: category?.id ?? null, subcategoryId: subcategory?.id ?? null }
}

function validateAccordion(accordion: Accordion, nodes: ResolvedNavigationNode[]): Accordion {
  const category = nodes.find((node) => node.id === accordion.categoryId && node.children)
  const categoryId = category?.id ?? null
  const subcategory = category?.children?.find((node) => node.id === accordion.subcategoryId && node.children)
  const subcategoryId = subcategory?.id ?? null
  return categoryId === accordion.categoryId && subcategoryId === accordion.subcategoryId
    ? accordion
    : { ...accordion, categoryId, subcategoryId }
}

export default function SidebarNavigation({ base, nodes, activePath, pathname, collapsed, mobileOpen, openCategory, badges }: Props) {
  const [accordion, setAccordion] = useState(() => accordionForRoute(pathname, activePath))
  const selection = accordion.pathname === pathname
    ? validateAccordion(accordion, nodes)
    : accordionForRoute(pathname, activePath)
  if (selection !== accordion) setAccordion(selection)

  const nav = useRef<HTMLElement>(null)
  const clickedHeading = useRef<{ pathname: string; button: HTMLButtonElement } | null>(null)
  const activePage = activePath.at(-1)?.id
  const { categoryId, subcategoryId } = selection

  useLayoutEffect(() => {
    if (clickedHeading.current?.pathname !== pathname) clickedHeading.current = null
    const container = nav.current
    if (!container || collapsed) return
    const heading = clickedHeading.current?.button
    const target = heading?.getAttribute('aria-expanded') === 'true' && container.contains(heading)
      ? heading
      : container.querySelector('[aria-current="page"]')
    if (!target || target.closest('[inert]')) return

    function reveal() {
      if (!container || !target || target.closest('[inert]')) return
      const viewport = container.getBoundingClientRect()
      const row = target.getBoundingClientRect()
      if (row.top < viewport.top) container.scrollTop += row.top - viewport.top
      else if (row.bottom > viewport.bottom) container.scrollTop += row.bottom - viewport.bottom
    }

    reveal()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(reveal)
    container.querySelectorAll('.sa-panel[data-open="true"]').forEach((panel) => observer.observe(panel))
    return () => observer.disconnect()
  }, [activePage, categoryId, subcategoryId, pathname, collapsed, mobileOpen])

  function renderNode(node: ResolvedNavigationNode, parentId?: string) {
    const { id, label, children, destination, badgeKey } = node
    const Icon = node.icon ?? (parentId === undefined ? Folder : undefined)
    const active = activePath.includes(node)
    const open = !collapsed && (parentId === undefined ? categoryId === id : categoryId === parentId && subcategoryId === id)
    const labelContent = <span className="sa-label">{label}</span>
    const icon = Icon && <Icon className="sa-icon" size={parentId === undefined ? 19 : 16} aria-hidden="true" />

    if (children) {
      const controlsId = parentId ? `staff-nav-${parentId}:${id}` : `staff-nav-${id}`
      return <li key={id}>
        <button
          type="button"
          className="sa-row"
          data-active={active}
          aria-expanded={open}
          aria-controls={controlsId}
          title={collapsed ? label : undefined}
          onClick={(event) => {
            clickedHeading.current = { pathname, button: event.currentTarget }
            if (collapsed) openCategory()
            setAccordion(parentId === undefined
              ? { pathname, categoryId: open ? null : id, subcategoryId: null }
              : { pathname, categoryId: parentId, subcategoryId: open ? null : id })
          }}
        >
          {icon}
          {labelContent}
          <ChevronDown className="sa-chevron" size={15} aria-hidden="true" />
        </button>
        <div id={controlsId} className="sa-panel" data-open={open} inert={!open} aria-hidden={!open || undefined}>
          <div className="sa-panel-content">
            <ul className="sa-list sa-children" role="list">
              {children.map((child) => renderNode(child, parentId ?? id))}
            </ul>
          </div>
        </div>
      </li>
    }

    const pending = destination.availability === 'backend-pending'
    const badge = badgeKey ? badges[badgeKey] : undefined
    const description = badge?.status === 'ready' ? `${badge.count} unread notifications`
      : badge?.status === 'loading' ? 'Unread count loading'
      : badge?.status === 'denied' ? 'Unread count access denied'
      : badge ? 'Unread count unavailable'
      : pending ? 'Backend pending' : undefined

    return <li key={id}>
      <NavLink className="sa-row sa-page" to={destinationHref(base, destination)} end aria-description={description}>
        {icon}
        {labelContent}
        {pending && <span className="sa-status" title="Backend pending" aria-hidden="true"><Clock3 size={13} /></span>}
        {badge && <span key={badge.status === 'ready' ? badge.count : badge.status} className="sa-badge" title={description} aria-hidden="true">
          {badge.status === 'ready' ? formatBadgeCount(badge.count) : '—'}
        </span>}
      </NavLink>
    </li>
  }

  return <nav ref={nav} className="sa-nav" aria-label="Workspace sections">
    <ul className="sa-list" role="list">{nodes.map((node) => renderNode(node))}</ul>
  </nav>
}
