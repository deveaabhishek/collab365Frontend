import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from '../store'
import type { UserRole } from '../constants/roles'

export function AuthGuard() {
  const user = useSelector((state: RootState) => state.auth.user)
  const location = useLocation()
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

export function RoleGuard({ role }: { role: UserRole }) {
  const user = useSelector((state: RootState) => state.auth.user)
  return user?.activeRole === role ? <Outlet /> : <Navigate to="/forbidden" replace />
}
