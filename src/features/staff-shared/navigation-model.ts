import {
  Activity, Bell, BriefcaseBusiness, CalendarDays, ChartNoAxesCombined, LayoutDashboard,
  ListChecks, MessageSquare, Settings, ShieldCheck, Users, UsersRound, Wallet, type LucideIcon,
} from 'lucide-react'
import type { BadgeKey, StaffDestination, StaffRole, StaffRouteId } from './staff-routes'

export const navigationIcons = {
  activity: Activity,
  bell: Bell,
  briefcase: BriefcaseBusiness,
  calendar: CalendarDays,
  chart: ChartNoAxesCombined,
  'list-checks': ListChecks,
  'message-square': MessageSquare,
  overview: LayoutDashboard,
  settings: Settings,
  shield: ShieldCheck,
  users: Users,
  'users-round': UsersRound,
  wallet: Wallet,
} satisfies Record<string, LucideIcon>

export type IconId = keyof typeof navigationIcons
export type Badge = { status: 'loading' | 'unavailable' | 'denied' } | { status: 'ready'; count: number }

export type NavigationNode = {
  id: string
  label?: string
  icon?: IconId
} & (
  | { routeId: StaffRouteId; children?: never }
  | { children: readonly NavigationNode[]; routeId?: never }
)

type NavigationPresentationV1 = {
  id: string
  label?: string
  icon?: IconId
  order?: number
  enabled?: boolean
  routeId?: StaffRouteId
  badgeKey?: BadgeKey
  children?: NavigationPresentationV1[]
}

export type NavigationResponseV1 = { version: 1; role?: StaffRole; navigation: NavigationPresentationV1[] }

export type ResolvedNavigationNode = {
  id: string
  label: string
  icon?: LucideIcon
} & (
  | { destination: StaffDestination; badgeKey?: BadgeKey; children?: never }
  | { children: ResolvedNavigationNode[]; destination?: never; badgeKey?: never }
)

export function page(routeId: StaffRouteId, label?: string): NavigationNode {
  return { id: routeId.slice(routeId.indexOf('.') + 1), routeId, label }
}

export function branch(id: string, label: string, children: readonly NavigationNode[], icon?: IconId): NavigationNode {
  return { id, label, children, icon }
}
