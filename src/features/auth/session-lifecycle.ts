import { setSessionFailureHandler, withSessionRevocation, type ApiError } from '../../api/client'
import { authApi, type CurrentUser } from '../../api/endpoints'
import { enrollmentHandoff, tokens, type PendingEnrollment } from '../../api/token-manager'
import { queryClient } from '../../app/query-client'
import { isUserRole } from '../../constants/roles'
import { store } from '../../store'
import { clearUser, setSessionPhase, setUser } from '../../store/auth'
import { cancelUserDirectoryRequests, scheduleUserDirectoryPrefetch } from '../user-directory/directory-queries'

const publicQueries = new Set(['categories', 'category', 'public-roles', 'public-influencer', 'public-portfolio'])
const privateQueries = { predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
  typeof queryKey[0] !== 'string' || !publicQueries.has(queryKey[0]) }

let sessionCheck: { generation: number; promise: Promise<CurrentUser> } | undefined
let initialization: Promise<unknown> | undefined
let revocation: Promise<void> | undefined
let tabChannel: BroadcastChannel | undefined

export function clearPrivateData() {
  cancelUserDirectoryRequests(queryClient)
  void queryClient.cancelQueries(privateQueries)
  queryClient.removeQueries(privateQueries)
  queryClient.getMutationCache().clear()
}

export function publishRevocation() {
  tabChannel?.postMessage('session-revoked')
}

export function clearSession(enrollment?: PendingEnrollment) {
  tokens.clear()
  clearPrivateData()
  if (enrollment) {
    enrollmentHandoff.set(enrollment)
    publishRevocation()
  }
  store.dispatch(clearUser())
}

export function setMfaPending(pending: boolean) {
  const phase = store.getState().auth.phase
  if (pending && (phase === 'anonymous' || phase === 'initializing') && !tokens.getAccess()) {
    store.dispatch(setSessionPhase('mfa-required'))
  } else if (!pending && phase === 'mfa-required') {
    store.dispatch(clearUser())
  }
}

export function confirmSession(commit?: (user: CurrentUser) => void) {
  if (!tokens.getAccess() || store.getState().auth.phase === 'signing-out') {
    return Promise.reject(new Error('The session is unavailable. Sign in again.'))
  }
  const generation = tokens.generation()
  if (sessionCheck?.generation === generation) return sessionCheck.promise
  const previous = store.getState().auth.user
  store.dispatch(setSessionPhase('initializing'))
  const promise = authApi.me()
    .then(current => {
      if (generation !== tokens.generation() || store.getState().auth.phase === 'signing-out') {
        throw new Error('The session changed. Sign in again.')
      }
      if (!isUserRole(current?.activeRole)) {
        throw Object.assign(new Error('The server returned an unknown active role.'), { code: 'INVALID_SESSION_ROLE' })
      }
      const scopeChanged = !previous || previous.id !== current.id || previous.email !== current.email ||
        previous.activeRole !== current.activeRole || previous.activeOrganizationId !== current.activeOrganizationId ||
        JSON.stringify(previous.roles) !== JSON.stringify(current.roles)
      if (scopeChanged) clearPrivateData()
      if (commit) commit(current)
      else store.dispatch(setUser(current))
      if (scopeChanged) scheduleUserDirectoryPrefetch(queryClient, current)
      return current
    })
    .catch((error: ApiError) => {
      if (generation === tokens.generation() && store.getState().auth.phase !== 'signing-out') {
        if (error.code === 'INVALID_SESSION_ROLE' || error.status === 401 || error.status === 403) clearSession()
        else {
          tokens.cancelRequests()
          clearPrivateData()
          store.dispatch(setSessionPhase('session-error'))
        }
      }
      throw error
    })
    .finally(() => {
      if (sessionCheck?.promise === promise) sessionCheck = undefined
    })
  sessionCheck = { generation, promise }
  return promise
}

export function revokeSession(action: () => Promise<unknown>) {
  if (revocation) return revocation
  const generation = tokens.generation()
  store.dispatch(setSessionPhase('signing-out'))
  clearPrivateData()
  revocation = withSessionRevocation(action)
    .then(publishRevocation)
    .catch(() => {
      throw new Error('You were signed out here. Server revocation could not be confirmed.')
    })
    .finally(() => {
      if (generation === tokens.generation()) clearSession()
      revocation = undefined
    })
  return revocation
}

function initializeSession() {
  const generation = tokens.generation()
  return initialization ??= (tokens.getAccess() ? Promise.resolve() : tokens.restore())
    .then(() => {
      if (store.getState().auth.phase !== 'initializing') return
      if (tokens.getAccess()) return confirmSession()
      store.dispatch(clearUser())
    })
    .catch(() => {
      if (tokens.generation() === generation && store.getState().auth.phase === 'initializing') clearSession()
    })
    .finally(() => { initialization = undefined })
}

export function installSessionLifecycle() {
  setSessionFailureHandler(status => {
    if (status === 'expired') clearSession()
    else if (store.getState().auth.phase !== 'session-error') {
      tokens.cancelRequests()
      clearPrivateData()
      store.dispatch(setSessionPhase('session-error'))
    }
  })

  function recheck() {
    const phase = store.getState().auth.phase
    if ((phase === 'authenticated' || phase === 'session-error') && tokens.getAccess()) {
      void confirmSession().catch(() => undefined)
    }
  }
  function onPageShow(event: PageTransitionEvent) {
    if (event.persisted) recheck()
  }
  const channel = typeof window.BroadcastChannel === 'function' ? new window.BroadcastChannel('cm365-session') : undefined
  tabChannel = channel
  if (channel) channel.onmessage = event => {
    if (event.data === 'session-revoked') recheck()
  }
  window.addEventListener('pageshow', onPageShow)

  if (store.getState().auth.phase === 'initializing') {
    void initializeSession()
  }

  return () => {
    channel?.close()
    if (tabChannel === channel) tabChannel = undefined
    window.removeEventListener('pageshow', onPageShow)
    setSessionFailureHandler()
  }
}
