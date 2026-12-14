import { useEffect, Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { setSessionExpiredHandler } from '../api/client'
import { useAuth } from '../features/auth/useAuth'
import { AuthGuard, RoleGuard } from '../guards/RouteGuards'
import { rolePath, USER_ROLES } from '../constants/roles'
import PublicLayout from '../layouts/PublicLayout'
import DashboardLayout from '../layouts/DashboardLayout'
import SuperAdminGuard from '../guards/SuperAdminGuard'
import SuperAdminLayout from '../layouts/super-admin/SuperAdminLayout'
import AdminGuard from '../guards/AdminGuard'
import AdminLayout from '../layouts/admin/AdminLayout'
import TeamManagerGuard from '../guards/TeamManagerGuard'
import TeamManagerLayout from '../layouts/team-manager/TeamManagerLayout'
import TeamMemberGuard from '../guards/TeamMemberGuard'
import TeamMemberLayout from '../layouts/team-member/TeamMemberLayout'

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
const SuperAdminDashboardPage = lazy(() => import('../pages/staff/super-admin/DashboardPage'))
const AdminModulePage = lazy(() => import('../pages/staff/super-admin/AdminModulePage'))
const SystemHealthPage = lazy(() => import('../pages/staff/super-admin/SystemHealthPage'))
const SuperAdminRolesPage = lazy(() => import('../pages/staff/super-admin/RolesPage'))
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

export default function App() {
  const { clear } = useAuth()
  useEffect(() => setSessionExpiredHandler(clear), [clear])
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
            <Route path={rolePath.SUPER_ADMIN} element={<SuperAdminLayout />}>
              <Route index element={<SuperAdminDashboardPage />} />
              <Route path="modules/:slug" element={<AdminModulePage />} />
              <Route path="roles" element={<SuperAdminRolesPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="health" element={<SystemHealthPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to={rolePath.SUPER_ADMIN} replace />} />
            </Route>
          </Route>
          <Route element={<AdminGuard />}>
            <Route path={rolePath.ADMIN} element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="activity" element={<AdminActivityPage />} />
              <Route path="permissions" element={<AdminPermissionsPage />} />
              <Route path="modules/:slug" element={<AdminWorkspaceModulePage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="health" element={<SystemHealthPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to={rolePath.ADMIN} replace />} />
            </Route>
          </Route>
          <Route element={<TeamManagerGuard />}>
            <Route path={rolePath.TEAM_MANAGER} element={<TeamManagerLayout />}>
              <Route index element={<TeamManagerDashboardPage />} />
              <Route path="activity" element={<TeamManagerActivityPage />} />
              <Route path="permissions" element={<TeamManagerPermissionsPage />} />
              <Route path="modules/:slug" element={<TeamManagerModulePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to={rolePath.TEAM_MANAGER} replace />} />
            </Route>
          </Route>
          <Route element={<TeamMemberGuard />}>
            <Route path={rolePath.TEAM_MEMBER} element={<TeamMemberLayout />}>
              <Route index element={<TeamMemberDashboardPage />} />
              <Route path="today" element={<TeamMemberTodayPage />} />
              <Route path="activity" element={<TeamMemberActivityPage />} />
              <Route path="permissions" element={<TeamMemberPermissionsPage />} />
              <Route path="modules/:slug" element={<TeamMemberModulePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to={rolePath.TEAM_MEMBER} replace />} />
            </Route>
          </Route>
          {USER_ROLES.filter((role) => !['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(role)).map((role) => (
            <Route key={role} element={<RoleGuard role={role} />}>
              <Route path={rolePath[role]} element={<DashboardLayout />}>
                <Route index element={<OverviewPage />} />
                <Route
                  path="profile"
                  element={
                    role === 'INFLUENCER' || role === 'INDIVIDUAL' ? (
                      <ProfilePage />
                    ) : (
                      <Navigate to="/forbidden" replace />
                    )
                  }
                />
                <Route
                  path="organizations"
                  element={
                    role === 'BRAND' ||
                    role === 'COMPANY' ||
                    role === 'BRAND_MANAGER' ? (
                      <OrganizationsPage />
                    ) : (
                      <Navigate to="/forbidden" replace />
                    )
                  }
                />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
          ))}
        </Route>
      </Routes>
    </Suspense>
  )
}
