import * as endpoints from '../../api/endpoints'
import { rolePath, type UserRole } from '../../constants/roles'
import { useAuth } from '../auth/useAuth'

const staffApi = {
  catalogApi: endpoints.catalogApi,
  notificationsApi: endpoints.notificationsApi,
  rolesApi: endpoints.rolesApi,
  sessionsApi: endpoints.sessionsApi,
  privacyApi: endpoints.privacyApi,
  healthApi: endpoints.healthApi,
  authApi: {
    reauthenticate: endpoints.authApi.reauthenticate,
    mfaStatus: endpoints.authApi.mfaStatus,
    factorReplace: endpoints.authApi.factorReplace,
    recoveryApprove: endpoints.authApi.recoveryApprove,
  },
}

export function useWorkspaceApi() {
  return staffApi
}

export function useWorkspace() {
  const { user, logout, clear, switchRole } = useAuth()
  return { user, home: user ? rolePath[user.activeRole] : '/', logout, clear, switchRole }
}

export function hasProfile(role: UserRole) {
  return role === 'INFLUENCER' || role === 'INDIVIDUAL'
}

export function hasOrganizations(role: UserRole) {
  return role === 'BRAND' || role === 'COMPANY' || role === 'BRAND_MANAGER'
}
