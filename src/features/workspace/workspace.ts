import { createContext, useContext, type ReactNode } from 'react'
import * as endpoints from '../../api/endpoints'
import { rolePath, type UserRole } from '../../constants/roles'
import { useAuth } from '../auth/useAuth'

export const liveStaffApi = {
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

type PreviewWorkspace = {
  api: typeof liveStaffApi
  user: endpoints.CurrentUser
  home: string
  controls: ReactNode
  exit: () => void
}

export const PreviewWorkspaceContext = createContext<PreviewWorkspace | null>(null)

export function useWorkspaceApi() {
  return useContext(PreviewWorkspaceContext)?.api ?? liveStaffApi
}

export function useWorkspace() {
  const preview = useContext(PreviewWorkspaceContext)
  const auth = useAuth()
  const user = preview?.user ?? auth.user
  const home = preview?.home ?? (user ? rolePath[user.activeRole] : '/')

  return {
    user,
    home,
    preview,
    logout: preview ? async () => preview.exit() : auth.logout,
    clear: preview?.exit ?? auth.clear,
    switchRole: auth.switchRole,
  }
}

export function hasProfile(role: UserRole) {
  return role === 'INFLUENCER' || role === 'INDIVIDUAL'
}

export function hasOrganizations(role: UserRole) {
  return role === 'BRAND' || role === 'COMPANY' || role === 'BRAND_MANAGER'
}
