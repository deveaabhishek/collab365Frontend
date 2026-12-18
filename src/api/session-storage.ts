import { apiConfig } from '../config/env'

export const sessionStorageKey = 'cm365.auth.session.v1'

export type StoredSession = {
  id: string
  accessToken: string
  refreshToken: string | null
}

function available() {
  // The API configuration accepts plain HTTP only for local loopback requests.
  const supportedApi = apiConfig.environment === 'local' || new URL(apiConfig.baseUrl).protocol === 'https:'
  return window.isSecureContext && supportedApi && Boolean(navigator.locks)
}

function clearLegacyStoredSession() {
  // Remove an obsolete copy of this application's key if present.
  try { window.localStorage.removeItem(sessionStorageKey) } catch { /* Storage is inaccessible. */ }
}

export function clearStoredSession() {
  try { window.sessionStorage.removeItem(sessionStorageKey) } catch { /* Storage is inaccessible. */ }
  clearLegacyStoredSession()
}

export function readStoredSession(): StoredSession | null {
  if (!available()) {
    clearStoredSession()
    return null
  }
  clearLegacyStoredSession()
  try {
    const raw = window.sessionStorage.getItem(sessionStorageKey)
    if (raw === null) return null
    const record = JSON.parse(raw)
    if (typeof record?.id === 'string' && /^[a-f0-9-]{36}$/.test(record.id) &&
        record.origin === apiConfig.baseUrl && record.version === apiConfig.apiVersion &&
        typeof record.accessToken === 'string' && record.accessToken &&
        (record.refreshToken === null || (typeof record.refreshToken === 'string' && record.refreshToken))) {
      return { id: record.id, accessToken: record.accessToken, refreshToken: record.refreshToken }
    }
  } catch { /* Invalid or inaccessible storage is treated as a missing session. */ }
  clearStoredSession()
  return null
}

export function writeStoredSession({ id, accessToken, refreshToken }: StoredSession) {
  window.sessionStorage.setItem(sessionStorageKey, JSON.stringify({
    id, origin: apiConfig.baseUrl, version: apiConfig.apiVersion, accessToken, refreshToken,
  }))
}

export function claimStoredSession(id: string): Promise<(() => void) | null> {
  if (!available()) return Promise.reject(new Error('Tab session storage requires HTTPS or localhost and a browser with Web Locks.'))
  // Session storage copied by an opener or Duplicate Tab can contain the same
  // single-use refresh token. Only one document may use that credential pair.
  return new Promise((resolve, reject) => {
    void navigator.locks.request(`cm365.auth.session.${id}`, { ifAvailable: true }, lock => {
      if (!lock) return resolve(null)
      return new Promise<void>(release => resolve(release))
    }).catch(() => reject(new Error('The browser could not reserve tab session storage.')))
  })
}
