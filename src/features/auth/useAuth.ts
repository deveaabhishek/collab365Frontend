import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { authApi, type CurrentUser, type Credentials } from '../../api/endpoints'
import { tokens } from '../../api/token-manager'
import { queryClient } from '../../app/query-client'
import { rolePath } from '../../constants/roles'
import { clearUser, setUser } from '../../store/auth'
import type { RootState } from '../../store'

export function useAuth() {
  const user = useSelector((state: RootState) => state.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  async function establish(credentials: Credentials) {
    if (!credentials.accessToken) throw new Error('Authentication was not completed')
    tokens.set(credentials)
    try {
      const current = await authApi.me()
      if (!current?.activeRole || !rolePath[current.activeRole]) throw new Error('Unknown active role')
      dispatch(setUser(current))
      navigate(rolePath[current.activeRole], { replace: true })
      return current
    } catch (error) {
      tokens.clear()
      throw error
    }
  }

  function clear(state?: object) {
    queryClient.cancelQueries()
    queryClient.clear()
    tokens.clear()
    dispatch(clearUser())
    navigate('/login', { replace: true, state })
  }

  async function logout() {
    try { await authApi.logout() } finally { clear() }
  }

  async function switchRole(role: CurrentUser['activeRole']) {
    const credentials = await authApi.switchRole(role)
    queryClient.cancelQueries()
    queryClient.clear()
    dispatch(clearUser())
    await establish(credentials)
  }

  return { user, establish, clear, logout, switchRole }
}
