import { useSelector } from 'react-redux'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { authApi, type CurrentUser, type Credentials } from '../../api/endpoints'
import { withRoleSwitch } from '../../api/client'
import { tokens, type PendingEnrollment } from '../../api/token-manager'
import { rolePath } from '../../constants/roles'
import { setUser } from '../../store/auth'
import { store } from '../../store'
import type { RootState } from '../../store'
import { clearPrivateData, clearSession, confirmSession, revokeSession } from './session-lifecycle'

export function useAuth() {
  const { user, phase } = useSelector((state: RootState) => state.auth)
  const navigate = useNavigate()

  async function establish(credentials: Partial<Credentials>) {
    if (!credentials.accessToken || !credentials.refreshToken) throw new Error('Authentication was not completed')
    if (store.getState().auth.phase === 'signing-out') throw new Error('The previous session is signing out.')
    clearPrivateData()
    await tokens.establish({ accessToken: credentials.accessToken, refreshToken: credentials.refreshToken })
    return confirmSession(enterWorkspace)
  }

  function enterWorkspace(current: CurrentUser) {
    // Commit the verified role and its route together.
    flushSync(() => {
      store.dispatch(setUser(current))
      navigate(rolePath[current.activeRole], { replace: true })
    })
  }

  function clear(enrollment?: PendingEnrollment) {
    clearSession(enrollment)
    navigate('/login', { replace: true })
  }

  async function switchRole(role: CurrentUser['activeRole']) {
    if (!user?.roles?.includes(role)) throw new Error('This role is not assigned to your account.')
    await withRoleSwitch(async generation => {
      const { accessToken } = await authApi.switchRole(role)
      if (generation !== tokens.generation()) return
      if (!accessToken) throw new Error('The server returned an invalid access context.')
      try { tokens.replaceAccess(accessToken) }
      catch {
        clearSession()
        throw new Error('The new role could not be saved. Sign in again.')
      }
      clearPrivateData()
      await confirmSession(enterWorkspace)
    })
  }

  return {
    user, phase, establish, clear, switchRole,
    retrySignIn: () => confirmSession(enterWorkspace),
    logout: () => revokeSession(authApi.logout),
  }
}
