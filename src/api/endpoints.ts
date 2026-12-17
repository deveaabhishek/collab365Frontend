import { api, publicClient, path, unwrap } from './client'
import type { PublicRole, UserRole } from '../constants/roles'

export type CurrentUser = { id?: string; email?: string; displayName?: string; activeRole: UserRole; roles?: UserRole[]; activeOrganizationId?: string | null }
export type Credentials = { accessToken: string; refreshToken?: string }
export type LoginResult = Partial<Credentials> & { next?: 'MFA_ENROLLMENT_REQUIRED' | 'MFA_CHALLENGE_REQUIRED'; challengeToken?: string }
type EnrollmentResult = LoginResult & { recoveryCodes?: unknown }
export const authApi = {
  login: async (body: { email: string; password: string }) => unwrap<LoginResult>(await publicClient.post(path('/auth/login'), body)),
  register: async (body: { email: string; password: string; displayName: string; roles: PublicRole[] }) => unwrap<unknown>(await publicClient.post(path('/auth/register'), body)),
  me: async () => unwrap<CurrentUser>(await api.get(path('/me'))),
  logout: async () => { await api.post(path('/auth/logout')) },
  switchRole: async (role: UserRole, organizationId?: string | null) => unwrap<Pick<Credentials, 'accessToken'>>(await api.post(path('/auth/switch-role'), { role, ...(organizationId === undefined ? {} : { organizationId }) })),
  reauthenticate: async (password: string, code?: string) => unwrap<unknown>(await api.post(path('/auth/reauthenticate'), { password, ...(code ? { code } : {}) })),
  enrollmentStart: async (challengeToken: string) => unwrap<{ provisioningUri?: string }>(await publicClient.post(path('/auth/mfa/enrollment/start'), { challengeToken })),
  enrollmentConfirm: async (challengeToken: string, code: string) => unwrap<EnrollmentResult>(await publicClient.post(path('/auth/mfa/enrollment/confirm'), { challengeToken, code })),
  challengeVerify: async (challengeToken: string, code: string) => unwrap<LoginResult>(await publicClient.post(path('/auth/mfa/challenge/verify'), { challengeToken, code })),
  recoveryRequest: async (challengeToken: string) => unwrap<unknown>(await publicClient.post(path('/auth/mfa/recovery-requests'), { challengeToken })),
  recoveryApprove: async (requestId: string) => unwrap<unknown>(await api.post(path(`/auth/mfa/recovery-requests/${encodeURIComponent(requestId)}/approve`))),
  mfaStatus: async () => unwrap<unknown>(await api.get(path('/auth/mfa/status'))),
  factorReplace: async (password: string, code: string) => unwrap<{ challengeToken: string; next: 'MFA_ENROLLMENT_REQUIRED' }>(await api.post(path('/auth/mfa/factor/replace'), { password, code })),
}

export const catalogApi = {
  categories: async (page = 1) => unwrap<unknown>(await publicClient.get(path('/categories'), { params: { page } })),
  category: async (id: string) => unwrap<unknown>(await publicClient.get(path(`/categories/${encodeURIComponent(id)}`))),
  roles: async () => unwrap<unknown>(await publicClient.get(path('/roles/public'))),
}

export const sessionsApi = {
  list: async () => unwrap<unknown>(await api.get(path('/sessions'))),
  current: async () => unwrap<unknown>(await api.get(path('/sessions/current'))),
  detail: async (id: string) => unwrap<unknown>(await api.get(path(`/sessions/${encodeURIComponent(id)}`))),
  revoke: async (id: string) => { await api.delete(path(`/sessions/${encodeURIComponent(id)}`)) },
  revokeOthers: async () => unwrap<{ revoked: number }>(await api.post(path('/sessions/revoke-others'))),
  revokeAll: async () => unwrap<{ revoked: number }>(await api.post(path('/sessions/revoke-all'))),
}

export const rolesApi = {
  mine: async () => unwrap<unknown>(await api.get(path('/roles/me'))),
  active: async () => unwrap<unknown>(await api.get(path('/roles/active'))),
}

export const individualApi = {
  create: async (biography?: string | null) => unwrap<unknown>(await api.post(path('/individuals/me'), biography === undefined ? {} : { biography })),
  get: async () => unwrap<unknown>(await api.get(path('/individuals/me'))),
  update: async (biography: string | null) => unwrap<unknown>(await api.patch(path('/individuals/me'), { biography })),
  dashboard: async () => unwrap<unknown>(await api.get(path('/individuals/me/dashboard'))),
}

export const influencerApi = {
  create: async (creatorName: string, bio?: string | null) => unwrap<unknown>(await api.post(path('/influencers/me'), { creatorName, ...(bio === undefined ? {} : { bio }) })),
  get: async () => unwrap<unknown>(await api.get(path('/influencers/me'))),
  update: async (body: { bio?: string | null; headline?: string | null; availableForWork?: boolean; profileVisibility?: 'PUBLIC' | 'PRIVATE' }) => unwrap<unknown>(await api.patch(path('/influencers/me'), body)),
  categories: async () => unwrap<unknown>(await api.get(path('/influencers/me/categories'))),
  setCategories: async (categoryIds: string[]) => unwrap<unknown>(await api.put(path('/influencers/me/categories'), { categoryIds })),
  languages: async () => unwrap<unknown>(await api.get(path('/influencers/me/languages'))),
  setLanguages: async (languageCodes: string[]) => unwrap<unknown>(await api.put(path('/influencers/me/languages'), { languageCodes })),
  pricing: async () => unwrap<unknown>(await api.get(path('/influencers/me/pricing'))),
  setPricing: async (body: { title: string; priceMinor: string; currency: 'INR'; description?: string | null }) => unwrap<unknown>(await api.put(path('/influencers/me/pricing'), body)),
  availability: async () => unwrap<unknown>(await api.get(path('/influencers/me/availability'))),
  setAvailability: async (body: { startAt: string; endAt: string; available: boolean }) => unwrap<unknown>(await api.put(path('/influencers/me/availability'), body)),
  dashboard: async () => unwrap<unknown>(await api.get(path('/influencers/me/dashboard'))),
  portfolio: async () => unwrap<unknown>(await api.get(path('/influencers/me/portfolio'))),
  addPortfolio: async (body: { title: string; contentUrl: string; public: boolean; description?: string }) => unwrap<unknown>(await api.post(path('/influencers/me/portfolio'), body)),
  editPortfolio: async (id: string, body: { title?: string; description?: string; public?: boolean }) => unwrap<unknown>(await api.patch(path(`/influencers/me/portfolio/${encodeURIComponent(id)}`), body)),
  deletePortfolio: async (id: string) => { await api.delete(path(`/influencers/me/portfolio/${encodeURIComponent(id)}`)) },
  publicProfile: async (id: string) => unwrap<unknown>(await publicClient.get(path(`/influencers/${encodeURIComponent(id)}`))),
  publicPortfolio: async (id: string) => unwrap<unknown>(await publicClient.get(path(`/influencers/${encodeURIComponent(id)}/portfolio`))),
}

export const organizationApi = {
  create: async (body: { name: string; slug: string; type: 'BRAND' | 'COMPANY' }) => unwrap<unknown>(await api.post(path('/organizations'), body)),
  list: async () => unwrap<unknown>(await api.get(path('/organizations'))),
  get: async (id: string) => unwrap<unknown>(await api.get(path(`/organizations/${encodeURIComponent(id)}`))),
  update: async (id: string, name: string) => unwrap<unknown>(await api.patch(path(`/organizations/${encodeURIComponent(id)}`), { name })),
  members: async (id: string) => unwrap<unknown>(await api.get(path(`/organizations/${encodeURIComponent(id)}/members`))),
  acceptInvitation: async (token: string) => unwrap<unknown>(await api.post(path('/organizations/invitations/accept'), { token })),
  invite: async (id: string, email: string, role: 'EDITOR' | 'VIEWER') => unwrap<unknown>(await api.post(path(`/organizations/${encodeURIComponent(id)}/invitations`), { email, role })),
  revokeInvitation: async (id: string, invitationId: string) => { await api.delete(path(`/organizations/${encodeURIComponent(id)}/invitations/${encodeURIComponent(invitationId)}`)) },
  transfer: async (id: string, recipientId: string) => unwrap<unknown>(await api.post(path(`/organizations/${encodeURIComponent(id)}/ownership-transfers`), { recipientId })),
  acceptTransfer: async (id: string, transferId: string) => unwrap<unknown>(await api.post(path(`/organizations/${encodeURIComponent(id)}/ownership-transfers/${encodeURIComponent(transferId)}/accept`))),
}

export const notificationsApi = {
  list: async (page = 1) => unwrap<unknown>(await api.get(path('/notifications'), { params: { page } })),
  unreadCount: async () => unwrap<unknown>(await api.get(path('/notifications/unread-count'))),
  get: async (id: string) => unwrap<unknown>(await api.get(path(`/notifications/${encodeURIComponent(id)}`))),
  read: async (id: string) => { await api.post(path(`/notifications/${encodeURIComponent(id)}/read`)) },
  readAll: async () => { await api.post(path('/notifications/read-all')) },
  preferences: async () => unwrap<unknown>(await api.get(path('/notifications/preferences'))),
  setPreference: async (body: { category: 'SECURITY' | 'TRANSACTIONAL' | 'MARKETING'; channel: 'IN_APP' | 'EMAIL' | 'SMS'; enabled: boolean }) => unwrap<unknown>(await api.patch(path('/notifications/preferences'), body)),
}

export const onboardingApi = {
  get: async () => unwrap<unknown>(await api.get(path('/onboarding'))),
  progress: async () => unwrap<unknown>(await api.get(path('/onboarding/progress'))),
  role: async (role: PublicRole) => unwrap<unknown>(await api.get(path(`/onboarding/${role}`))),
  completeStep: async (role: PublicRole, step: 'EMAIL_VERIFIED' | 'PROFILE_CREATED' | 'ORGANIZATION_CREATED' | 'MANAGER_PROFILE_CREATED' | 'PHONE_VERIFIED') => unwrap<unknown>(await api.post(path('/onboarding/steps'), { role, step })),
}

export const privacyApi = {
  preferences: async () => unwrap<unknown>(await api.get(path('/privacy/preferences'))),
  consents: async () => unwrap<unknown>(await api.get(path('/privacy/consents'))),
}

export const customerPageSize = 20

export const supportApi = {
  list: async (page = 1) => unwrap<unknown>(await api.get(path('/support/tickets'), { params: { page, size: customerPageSize } })),
  create: async (body: { subject: string; description: string }) => unwrap<{ id: string }>(await api.post(path('/support/tickets'), body)),
  detail: async (id: string) => unwrap<unknown>(await api.get(path(`/support/tickets/${encodeURIComponent(id)}`))),
  messages: async (id: string, page = 1) => unwrap<unknown>(await api.get(path(`/support/tickets/${encodeURIComponent(id)}/messages`), { params: { page, size: customerPageSize } })),
  reply: async (id: string, body: string) => unwrap<unknown>(await api.post(path(`/support/tickets/${encodeURIComponent(id)}/messages`), { body })),
}

export const verificationApi = {
  list: async (page = 1) => unwrap<unknown>(await api.get(path('/verification'), { params: { page, size: customerPageSize } })),
  detail: async (id: string) => unwrap<unknown>(await api.get(path(`/verification/${encodeURIComponent(id)}`))),
}

async function healthProbe(endpoint: string) {
  const { data } = await publicClient.get<unknown>(endpoint)
  if (!data || typeof data !== 'object' || Array.isArray(data) || !('status' in data) || typeof data.status !== 'string') {
    throw new Error('The service returned an unexpected health response.')
  }
  return data
}

export const healthApi = {
  health: () => healthProbe('/health'),
  live: () => healthProbe('/health/live'),
  ready: () => healthProbe('/health/ready'),
}
