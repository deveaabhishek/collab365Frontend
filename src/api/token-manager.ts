import { claimStoredSession, clearStoredSession, readStoredSession, sessionPersistenceEnabled, writeStoredSession } from './session-storage'

let accessToken: string | null = null
let refreshToken: string | null = null
let generation = 0
let requests = new AbortController()
let stored: { id: string; release: () => void } | undefined
let persist = false
let refreshUncertain = false
let persistenceEpoch = 0

function write(access: string, refresh: string | null) {
  if (stored && persist) writeStoredSession({ id: stored.id, accessToken: access, refreshToken: refresh })
}

function stopPersistence() {
  persistenceEpoch += 1
  persist = false
  clearStoredSession()
}

function releaseStorage() {
  stopPersistence()
  stored?.release()
  stored = undefined
}

function cancelRequests() {
  requests.abort()
  requests = new AbortController()
}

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
  requestSignal: () => requests.signal,
  cancelRequests,
  stopPersistence,
  async establish(value: { accessToken: string; refreshToken: string }) {
    releaseStorage()
    if (sessionPersistenceEnabled) {
      const expected = persistenceEpoch
      const id = crypto.randomUUID()
      const release = await claimStoredSession(id)
      if (!release) throw new Error('The browser could not reserve tab session storage.')
      if (persistenceEpoch !== expected) {
        release()
        throw new Error('The session changed. Sign in again.')
      }
      stored = { id, release }
      persist = true
      try { write(value.accessToken, value.refreshToken) }
      catch {
        releaseStorage()
        throw new Error('The browser could not save the tab session.')
      }
    }
    tokens.set(value)
  },
  async restore() {
    const record = readStoredSession()
    if (!record) return
    const expected = persistenceEpoch
    const release = await claimStoredSession(record.id)
    if (persistenceEpoch !== expected) return release?.()
    if (!release) return clearStoredSession()
    stored = { id: record.id, release }
    persist = true
    tokens.set({ accessToken: record.accessToken, refreshToken: record.refreshToken ?? undefined })
    refreshUncertain = record.refreshToken === null
  },
  set(value: { accessToken: string; refreshToken?: string }) {
    generation += 1
    cancelRequests()
    accessToken = value.accessToken
    refreshToken = value.refreshToken ?? null
    refreshUncertain = false
  },
  replaceAccess(value: string) {
    write(value, refreshUncertain ? null : refreshToken)
    generation += 1
    cancelRequests()
    accessToken = value
  },
  beginRefresh() {
    refreshUncertain = true
    if (accessToken) write(accessToken, null)
  },
  isRefreshUncertain: () => refreshUncertain,
  rotate(value: { accessToken: string; refreshToken: string }) {
    write(value.accessToken, value.refreshToken)
    accessToken = value.accessToken
    refreshToken = value.refreshToken
    refreshUncertain = false
  },
  clear() {
    releaseStorage()
    generation += 1
    cancelRequests()
    accessToken = null
    refreshToken = null
    refreshUncertain = false
    pendingEnrollment = null
  },
}
