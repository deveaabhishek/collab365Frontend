import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import type { RootState } from '../store'
import type { UserRole } from '../constants/roles'
import { clearSession, confirmSession } from '../features/auth/session-lifecycle'

export function AuthGuard() {
  const { user, phase } = useSelector((state: RootState) => state.auth)
  const location = useLocation()
  if (phase === 'initializing' || phase === 'signing-out') {
    return <main className="mx-auto max-w-lg px-5 py-20" role="status">
      {phase === 'signing-out' ? 'Signing out…' : 'Checking your session…'}
    </main>
  }
  if (phase === 'session-error') {
    return <main className="mx-auto max-w-lg space-y-4 px-5 py-20">
      <h1 className="text-2xl font-bold">Session check unavailable</h1>
      <p>Try again to check your session, or sign in again.</p>
      <button type="button" className="mr-5 rounded-lg bg-violet-700 px-4 py-2 text-white"
        onClick={() => void confirmSession().catch(() => undefined)}>Retry session check</button>
      <Link to="/login" replace onClick={() => clearSession()}>Sign in again</Link>
    </main>
  }
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname }} />
}

export function RoleGuard({ role }: { role: UserRole }) {
  const user = useSelector((state: RootState) => state.auth.user)
  return user?.activeRole === role ? <Outlet /> : <Navigate to="/forbidden" replace />
}
