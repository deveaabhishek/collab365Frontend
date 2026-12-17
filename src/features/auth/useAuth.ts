import { useDispatch, useSelector } from 'react-redux'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { authApi, type CurrentUser, type Credentials } from '../../api/endpoints'
import { withRoleSwitch } from '../../api/client'
import { enrollmentHandoff, tokens, type PendingEnrollment } from '../../api/token-manager'
import { queryClient } from '../../app/query-client'
import { isUserRole, rolePath } from '../../constants/roles'
import { clearUser, setUser } from '../../store/auth'
import type { RootState } from '../../store'

export function useAuth() {
  const user = useSelector((state: RootState) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  async function establish(credentials: Partial<Credentials>) {
    if (!credentials.accessToken || !credentials.refreshToken) throw new Error('Authentication was not completed')
    queryClient.cancelQueries()
    queryClient.clear()
    dispatch(clearUser())
    tokens.set({ accessToken: credentials.accessToken, refreshToken: credentials.refreshToken })
    const generation = tokens.generation()
    try {
      const current = await authApi.me()
      if (generation !== tokens.generation()) throw new Error('The session changed. Sign in again.')
      if (!isUserRole(current?.activeRole)) throw new Error('Unknown active role')
      // Commit the verified role and its route together so the outgoing guard
      // cannot interpret the new role as an attempt to enter the old workspace.
      flushSync(() => {
        dispatch(setUser(current))
        navigate(rolePath[current.activeRole], { replace: true })
      })
      return current
    } catch (error) {
      if (generation === tokens.generation()) tokens.clear()
      throw error
    }
  }

  function clear(enrollment?: PendingEnrollment) {
    queryClient.cancelQueries()
    queryClient.clear()
    tokens.clear()
    if (enrollment?.next === 'MFA_ENROLLMENT_REQUIRED' && enrollment.challengeToken) enrollmentHandoff.set(enrollment)
    dispatch(clearUser())
    navigate('/login', { replace: true })
  }

  async function logout() {
    const generation = tokens.generation()
    try { await authApi.logout() } finally {
      if (generation === tokens.generation()) clear()
    }
  }

  async function switchRole(role: CurrentUser['activeRole']) {
    await withRoleSwitch(async generation => {
      const { accessToken } = await authApi.switchRole(role)
      if (generation !== tokens.generation()) return
      await establish({ accessToken, refreshToken: tokens.getRefresh() ?? undefined })
    })
  }

  return { user, establish, clear, logout, switchRole }
}
