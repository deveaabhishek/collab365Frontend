import { useEffect, Suspense, lazy } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import { installSessionLifecycle } from '../features/auth/session-lifecycle'
import { useAuth } from '../features/auth/useAuth'
import { AuthGuard, RoleGuard } from '../guards/RouteGuards'
import { rolePath, PUBLIC_ROLES } from '../constants/roles'
import { hasOrganizations, hasProfile, useWorkspace } from '../features/workspace/workspace'
import { staffPaths, type StaffRole } from '../features/staff-shared/staff-routes'
import { directoryCategories } from '../features/user-directory/directory-categories'
import StaffWorkspaceLayout from '../features/staff-shared/StaffWorkspaceLayout'
import PublicLayout from '../layouts/PublicLayout'
import DashboardLayout from '../layouts/DashboardLayout'
import SuperAdminGuard from '../guards/SuperAdminGuard'
import AdminGuard from '../guards/AdminGuard'
import TeamManagerGuard from '../guards/TeamManagerGuard'
import TeamMemberGuard from '../guards/TeamMemberGuard'

const HomePage = lazy(() => import('../pages/public/HomePage'))
const CategoriesPage = lazy(() => import('../pages/public/CategoriesPage'))
const CategoryPage = lazy(() => import('../pages/public/CategoryPage'))
const PublicInfluencerPage = lazy(
  () => import('../pages/public/PublicInfluencerPage'),
)
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const OverviewPage = lazy(() => import('../pages/dashboard/OverviewPage'))
const ProfilePage = lazy(() => import('../pages/dashboard/ProfilePage'))
const OrganizationsPage = lazy(
  () => import('../pages/dashboard/OrganizationsPage'),
)
const NotificationsPage = lazy(
  () => import('../pages/dashboard/NotificationsPage'),
)
const SettingsPage = lazy(() => import('../pages/dashboard/SettingsPage'))
const OnboardingPage = lazy(() => import('../pages/dashboard/OnboardingPage'))
const SupportPage = lazy(() => import('../pages/dashboard/SupportPage'))
const SupportDetailPage = lazy(() => import('../pages/dashboard/SupportPage').then(module => ({ default: module.SupportDetailPage })))
const VerificationPage = lazy(() => import('../pages/dashboard/VerificationPage'))
const VerificationDetailPage = lazy(() => import('../pages/dashboard/VerificationPage').then(module => ({ default: module.VerificationDetailPage })))
const UserDirectoryPage = lazy(() => import('../pages/staff/UserDirectoryPage'))
const SuperAdminDashboardPage = lazy(() => import('../pages/staff/super-admin/DashboardPage'))
const AdminModulePage = lazy(() => import('../pages/staff/super-admin/AdminModulePage'))
const SystemHealthPage = lazy(() => import('../pages/staff/super-admin/SystemHealthPage'))
const SuperAdminRolesPage = lazy(() => import('../pages/staff/super-admin/RolesPage'))
const InvitationsPage = lazy(() => import('../pages/staff/super-admin/InvitationsPage'))
const AdminCategoriesPage = lazy(() => import('../pages/staff/super-admin/AdminCategoriesPage'))
const AdminDashboardPage = lazy(() => import('../pages/staff/admin/DashboardPage'))
const AdminWorkspaceModulePage = lazy(() => import('../pages/staff/admin/AdminModulePage'))
const AdminPermissionsPage = lazy(() => import('../pages/staff/admin/MyPermissionsPage'))
const AdminActivityPage = lazy(() => import('../pages/staff/admin/MyActivityPage'))
const TeamManagerDashboardPage = lazy(() => import('../pages/staff/team-manager/DashboardPage'))
const TeamManagerModulePage = lazy(() => import('../pages/staff/team-manager/ModulePage'))
const TeamManagerPermissionsPage = lazy(() => import('../pages/staff/team-manager/MyPermissionsPage'))
const TeamManagerActivityPage = lazy(() => import('../pages/staff/team-manager/MyActivityPage'))
const TeamMemberDashboardPage = lazy(() => import('../pages/staff/team-member/DashboardPage'))
const TeamMemberModulePage = lazy(() => import('../pages/staff/team-member/ModulePage'))
const TeamMemberPermissionsPage = lazy(() => import('../pages/staff/team-member/MyPermissionsPage'))
const TeamMemberTodayPage = lazy(() => import('../pages/staff/team-member/TodayPage'))
const TeamMemberActivityPage = lazy(() => import('../pages/staff/team-member/MyActivityPage'))

function WorkspaceSection({ section, children }: { section: 'profile' | 'organizations'; children: ReactNode }) {
  const { user } = useWorkspace()
  const permitted = user && (section === 'profile' ? hasProfile(user.activeRole) : hasOrganizations(user.activeRole))
  return permitted ? children : <Navigate to="/forbidden" replace />
}

function workspaceRoutes() {
  return <>
    <Route index element={<OverviewPage />} />
    <Route path="profile" element={<WorkspaceSection section="profile"><ProfilePage /></WorkspaceSection>} />
    <Route path="organizations" element={<WorkspaceSection section="organizations"><OrganizationsPage /></WorkspaceSection>} />
    <Route path="notifications" element={<NotificationsPage />} />
    <Route path="onboarding" element={<OnboardingPage />} />
    <Route path="support" element={<SupportPage />} />
    <Route path="support/:ticketId" element={<SupportDetailPage />} />
    <Route path="verification" element={<VerificationPage />} />
    <Route path="verification/:verificationId" element={<VerificationDetailPage />} />
    <Route path="settings" element={<SettingsPage />} />
  </>
}

const directoryRoutes = (Object.keys(directoryCategories) as Array<keyof typeof directoryCategories>).map(category => (
  <Route key={category} path={`modules/${category}`} element={<UserDirectoryPage key={category} category={category} />} />
))

const staffPages = {
  SUPER_ADMIN: <>
    <Route index element={<SuperAdminDashboardPage />} />
    {directoryRoutes}
    <Route path={staffPaths.module} element={<AdminModulePage />} />
    <Route path={staffPaths.roles} element={<SuperAdminRolesPage />} />
    <Route path={staffPaths.invitations} element={<InvitationsPage />} />
    <Route path={staffPaths.categories} element={<AdminCategoriesPage />} />
    <Route path={staffPaths.health} element={<SystemHealthPage />} />
  </>,
  ADMIN: <>
    <Route index element={<AdminDashboardPage />} />
    {directoryRoutes}
    <Route path={staffPaths.activity} element={<AdminActivityPage />} />
    <Route path={staffPaths.permissions} element={<AdminPermissionsPage />} />
    <Route path={staffPaths.module} element={<AdminWorkspaceModulePage />} />
    <Route path={staffPaths.categories} element={<AdminCategoriesPage />} />
    <Route path={staffPaths.health} element={<SystemHealthPage />} />
  </>,
  TEAM_MANAGER: <>
    <Route index element={<TeamManagerDashboardPage />} />
    <Route path={staffPaths.activity} element={<TeamManagerActivityPage />} />
    <Route path={staffPaths.permissions} element={<TeamManagerPermissionsPage />} />
    <Route path={staffPaths.module} element={<TeamManagerModulePage />} />
  </>,
  TEAM_MEMBER: <>
    <Route index element={<TeamMemberDashboardPage />} />
    <Route path={staffPaths.today} element={<TeamMemberTodayPage />} />
    <Route path={staffPaths.activity} element={<TeamMemberActivityPage />} />
    <Route path={staffPaths.permissions} element={<TeamMemberPermissionsPage />} />
    <Route path={staffPaths.module} element={<TeamMemberModulePage />} />
  </>,
} satisfies Record<StaffRole, ReactNode>

function staffRoutes(role: StaffRole, base?: string) {
  return <Route path={base} element={<StaffWorkspaceLayout />}>
    {staffPages[role]}
    <Route path={staffPaths.notifications} element={<NotificationsPage />} />
    <Route path={staffPaths.settings} element={<SettingsPage />} />
    <Route path="*" element={<Navigate to={base ?? rolePath[role]} replace />} />
  </Route>
}

function AdminWorkspace() {
  const role = useAuth().user?.activeRole
  if (role !== 'ADMIN' && role !== 'TEAM_MANAGER') return <Navigate to="/forbidden" replace />
  return <Routes>{staffRoutes(role)}</Routes>
}

function LegacyStaffRoute({ role }: { role: StaffRole }) {
  const { pathname, search, hash } = useLocation()
  const child = useParams()['*']
  // Preserve the original encoded path rather than a decoded router parameter.
  const suffix = child ? pathname.split('/').slice(3).join('/') : ''
  return <Navigate to={`${rolePath[role]}${suffix ? `/${suffix}` : ''}${search}${hash}`} replace />
}

export default function App() {
  useEffect(installSessionLifecycle, [])
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading…
        </div>
      }
    >
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="categories/:id" element={<CategoryPage />} />
          <Route path="influencers/:id" element={<PublicInfluencerPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route
            path="forbidden"
            element={
              <div className="mx-auto max-w-3xl px-5 py-20">
                <h1 className="text-3xl font-bold">Access denied</h1>
                <p className="mt-3">
                  This page is not available for your active role.
                </p>
              </div>
            }
          />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-3xl px-5 py-20">
                <h1 className="text-3xl font-bold">Page not found</h1>
              </div>
            }
          />
        </Route>
        <Route element={<AuthGuard />}>
          <Route element={<SuperAdminGuard />}>
            {staffRoutes('SUPER_ADMIN', rolePath.SUPER_ADMIN)}
            <Route path="/staff/super-admin/*" element={<LegacyStaffRoute role="SUPER_ADMIN" />} />
          </Route>
          <Route element={<AdminGuard />}>
            <Route path="/staff/admin/*" element={<LegacyStaffRoute role="ADMIN" />} />
          </Route>
          <Route element={<TeamManagerGuard />}>
            <Route path="/staff/team-manager/*" element={<LegacyStaffRoute role="TEAM_MANAGER" />} />
          </Route>
          <Route path="/admin/*" element={<AdminWorkspace />} />
          <Route element={<TeamMemberGuard />}>
            {staffRoutes('TEAM_MEMBER', rolePath.TEAM_MEMBER)}
            <Route path="/staff/team-member/*" element={<LegacyStaffRoute role="TEAM_MEMBER" />} />
          </Route>
          {PUBLIC_ROLES.map((role) => (
            <Route key={role} element={<RoleGuard role={role} />}>
              <Route path={rolePath[role]} element={<DashboardLayout />}>
                {workspaceRoutes()}
              </Route>
            </Route>
          ))}
        </Route>
      </Routes>
    </Suspense>
  )
}
