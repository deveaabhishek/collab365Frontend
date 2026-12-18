import { Suspense, useMemo } from 'react'
import { Link, Navigate, Outlet, matchPath, useLocation } from 'react-router-dom'
import { lazy, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { useWorkspace, useWorkspaceApi } from '../workspace/workspace'
import { activeNavigationPath, formatBadgeCount, isStaffRole, navigationRepository, staffWorkspaceLabels } from './navigation'
import type { Badge } from './navigation-model'
import { destinationHref, staffDestinations, staffPaths } from './staff-routes'
import StaffSidebar from './StaffSidebar'
import { errorMessage, record } from '../../lib/data'
import { getPreviewView } from '../sample-workspace/availability'
import type { TaskOverrides, TaskStatus } from '../sample-workspace/data'
import type { StaffRole } from './staff-routes'

const SampleWorkspace = __CM365_PREVIEW_DATA__ ? lazy(() => import('../sample-workspace/SampleWorkspace')) : null

export default function StaffWorkspaceLayout() {
  const { user, home: base, logout } = useWorkspace()
  const { notificationsApi } = useWorkspaceApi()
  const { pathname } = useLocation()
  const role = isStaffRole(user?.activeRole) ? user.activeRole : undefined
  const nodes = useMemo(() => role ? navigationRepository.getNavigation(role) : [], [role])
  const destinations = role ? staffDestinations[role] : []
  const destination = destinations.find((item) => matchPath(destinationHref(base, item), pathname))
  const activePath = activeNavigationPath(nodes, destination?.id)
  const previewView = SampleWorkspace ? getPreviewView(destination?.id) : undefined
  const [sampleTasks, setSampleTasks] = useState<Partial<Record<StaffRole, TaskOverrides>>>({})
  const notifications = destinations.find((item) => item.path === staffPaths.notifications)
  const settings = destinations.find((item) => item.path === staffPaths.settings)
  const notificationsVisible = notifications && activeNavigationPath(nodes, notifications.id).length > 0
  const settingsVisible = settings && activeNavigationPath(nodes, settings.id).length > 0

  const unread = useQuery({
    queryKey: ['unread-count'],
    queryFn: notificationsApi.unreadCount,
    enabled: Boolean(notificationsVisible),
  })
  const count = typeof unread.data === 'number' ? unread.data : record(unread.data).count
  const badge: Badge = unread.isSuccess && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0
    ? { status: 'ready', count }
    : { status: unread.isPending ? 'loading' : record(unread.error).status === 403 ? 'denied' : 'unavailable' }

  if (!role) return <Navigate to="/forbidden" replace />
  const labels = staffWorkspaceLabels[role]
  const title = activePath.at(-1)?.label ?? destination?.label ?? labels.role

  function updateSampleTask(id: string, status: TaskStatus) {
    if (role) setSampleTasks(current => ({ ...current, [role]: { ...current[role], [id]: status } }))
  }

  return (
    <StaffSidebar
      key={role}
      workspace={labels.workspace}
      base={base}
      nodes={nodes}
      activePath={activePath}
      badges={{ 'notifications.unread': badge }}
      accountName={user?.displayName || user?.email || 'Account'}
      accountHref={settingsVisible ? destinationHref(base, settings) : undefined}
      logoutLabel="Sign out"
      onLogout={() => logout().catch(error => toast.error(errorMessage(error)))}
    >
      {menuButton => <>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-[#e1d5ec] bg-[#fbf8ff]/95 px-5 backdrop-blur lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {menuButton}
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#715784]">{labels.role}</p>
              <h1 className="truncate text-xl font-bold tracking-tight text-[#24152d]">{title}</h1>
            </div>
          </div>
          {notificationsVisible && <Link
            to={destinationHref(base, notifications)}
            className="relative shrink-0 rounded-lg p-2 hover:bg-[#eee1fa] focus-visible:outline-2 focus-visible:outline-[#592e9d]"
            aria-label={badge.status === 'ready' ? `My notifications, ${badge.count} unread` : 'My notifications'}
          >
            <Bell size={20} aria-hidden="true" />
            {badge.status === 'ready' && badge.count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-[#592e9d] px-1.5 text-[10px] font-bold text-white" aria-hidden="true">{formatBadgeCount(badge.count)}</span>}
          </Link>}
        </header>
        <main className="mx-auto w-full max-w-[1600px] px-5 py-7 lg:px-8 lg:py-9">
          <Suspense fallback={<p role="status">Loading page…</p>}>
            {(!previewView || previewView === 'overview') && <Outlet />}
            {SampleWorkspace && previewView && <SampleWorkspace key={destination?.id} role={role} view={previewView}
              destination={destination?.id} title={title} overrides={sampleTasks[role]} onTaskStatus={updateSampleTask} />}
          </Suspense>
        </main>
      </>}
    </StaffSidebar>
  )
}
