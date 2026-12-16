let accessToken: string | null = null
let refreshToken: string | null = null
let generation = 0

export type PendingEnrollment = { next: 'MFA_ENROLLMENT_REQUIRED'; challengeToken: string }
let pendingEnrollment: PendingEnrollment | null = null

export const enrollmentHandoff = {
  read: () => pendingEnrollment,
  set(value: PendingEnrollment | null) { pendingEnrollment = value },
}

export const tokens = {
  getAccess: () => accessToken,
  getRefresh: () => refreshToken,
  generation: () => generation,
  set(value: { accessToken: string; refreshToken?: string }) {
    generation += 1
    accessToken = value.accessToken
    refreshToken = value.refreshToken ?? null
  },
  rotate(value: { accessToken: string; refreshToken: string }) {
    accessToken = value.accessToken
    refreshToken = value.refreshToken
  },
  clear() {
    generation += 1
    accessToken = null
    refreshToken = null
    pendingEnrollment = null
  },
}
