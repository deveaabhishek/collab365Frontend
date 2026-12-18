import axios, { type InternalAxiosRequestConfig } from 'axios'
import { apiConfig } from '../config/env'
import { tokens } from './token-manager'

export type ApiError = Error & { status?: number; code?: string; requestId?: string }
const transport = { baseURL: apiConfig.baseUrl, timeout: apiConfig.timeoutMs, withCredentials: apiConfig.withCredentials, allowAbsoluteUrls: false }
export const publicClient = axios.create(transport)
export const api = axios.create(transport)
publicClient.interceptors.response.use(response => response, (error: unknown) => Promise.reject(normalizeError(error)))

type AuthenticatedRequest = InternalAxiosRequestConfig & { generation?: number; replayed?: boolean }

let revoking: number | undefined

function isSessionRevocation(config: AuthenticatedRequest) {
  if (config.method === 'post') return config.url === path('/auth/logout') || config.url === path('/sessions/revoke-all')
  return config.method === 'delete' && config.url?.startsWith(path('/sessions/'))
}

api.interceptors.request.use((config: AuthenticatedRequest) => {
  const token = tokens.getAccess()
  if (config.replayed && config.generation !== tokens.generation()) throw new axios.CanceledError('The session changed.')
  config.generation = tokens.generation()
  if (revoking === config.generation && !isSessionRevocation(config)) throw new axios.CanceledError('The session is signing out.')
  const signal = tokens.requestSignal()
  config.signal = config.signal ? AbortSignal.any([config.signal as AbortSignal, signal]) : signal
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  else config.headers.delete('Authorization')
  return config
}, error => { throw error }, { synchronous: true })

let refresh: { generation: number; promise: Promise<void> } | undefined
let switchingRole: number | undefined
let uncertainRefresh: { generation: number; error: ApiError } | undefined
let onSessionFailure: ((status: 'expired' | 'unavailable') => void) | undefined
export function setSessionFailureHandler(handler?: (status: 'expired' | 'unavailable') => void) { onSessionFailure = handler }

async function refreshOnce(generation: number) {
  if (tokens.isRefreshUncertain()) throw new Error('The previous refresh may have consumed the credential.')
  const refreshToken = tokens.getRefresh()
  if (!refreshToken) throw Object.assign(new Error('Your session has expired.'), { status: 401 })
  tokens.beginRefresh()
  const response = await publicClient.post(path('/auth/refresh'), { refreshToken })
  const data = unwrap<{ accessToken?: string; refreshToken?: string }>(response)
  if (typeof data?.accessToken !== 'string' || !data.accessToken || typeof data.refreshToken !== 'string' || !data.refreshToken) {
    throw new Error('Invalid refresh response')
  }
  if (generation === tokens.generation()) tokens.rotate({ accessToken: data.accessToken, refreshToken: data.refreshToken })
}

function refreshSession(generation: number) {
  if (refresh?.generation === generation) return refresh.promise
  if (uncertainRefresh?.generation === generation) return Promise.reject(uncertainRefresh.error)
  const promise = refreshOnce(generation).catch((cause: ApiError) => {
    if (cause.status && [400, 401, 403].includes(cause.status)) throw cause
    // A lost response may have consumed the single-use refresh credential.
    const error = Object.assign(new Error('The session could not be renewed. Check your session or sign in again.'), {
      code: 'SESSION_REFRESH_UNCERTAIN',
      status: cause.status,
    })
    if (generation === tokens.generation()) uncertainRefresh = { generation, error }
    throw error
  }).finally(() => {
    if (refresh?.generation === generation) refresh = undefined
  })
  refresh = { generation, promise }
  return promise
}

export async function withRoleSwitch(action: (generation: number) => Promise<void>) {
  const generation = tokens.generation()
  if (revoking === generation) throw new Error('The session is signing out.')
  if (switchingRole === generation) throw new Error('A role switch is already in progress.')
  switchingRole = generation
  try {
    if (refresh?.generation === generation) await refresh.promise
    if (generation === tokens.generation()) await action(generation)
  } finally {
    if (switchingRole === generation) switchingRole = undefined
  }
}

export async function withSessionRevocation(action: () => Promise<unknown>) {
  const generation = tokens.generation()
  revoking = generation
  tokens.stopPersistence()
  tokens.cancelRequests()
  try {
    // Use the current bearer if an already-started rotation completed.
    if (refresh?.generation === generation) await refresh.promise.catch(() => undefined)
    if (generation !== tokens.generation() || !tokens.getAccess()) throw new Error('The session is unavailable.')
    await action()
  } finally {
    if (revoking === generation) revoking = undefined
  }
}

const safeMethods = new Set(['get', 'head', 'options'])

api.interceptors.response.use(response => {
  const config: AuthenticatedRequest = response.config
  if (config.generation !== tokens.generation() || config.signal?.aborted) throw new axios.CanceledError('The session changed.')
  return response
}, async (error: unknown) => {
  const failure = normalizeError(error)
  if (!axios.isAxiosError(error)) throw failure
  const original = error.config as AuthenticatedRequest | undefined
  if (original?.signal?.aborted) throw failure
  const generation = original?.generation
  const bearer = original?.headers.get('Authorization')
  if (failure.status !== 401 || !original || !bearer || generation === undefined || generation !== tokens.generation()) {
    throw failure
  }
  const revocationRequest = revoking === generation && isSessionRevocation(original)
  if (revoking === generation && !revocationRequest) throw new axios.CanceledError('The session is signing out.')
  if (switchingRole === generation && original.url !== path('/auth/switch-role') && !revocationRequest) {
    throw new Error('Your role is changing. Try again after the switch.')
  }

  try {
    if (original.replayed) {
      if (bearer !== `Bearer ${tokens.getAccess()}`) throw new axios.CanceledError('The access context changed.')
      throw failure
    }
    if (bearer === `Bearer ${tokens.getAccess()}`) await refreshSession(generation)
  } catch (cause) {
    const refreshError = cause as ApiError
    if (generation === tokens.generation() && revoking !== generation && !axios.isCancel(cause)) {
      if (refreshError.code === 'SESSION_REFRESH_UNCERTAIN') onSessionFailure?.('unavailable')
      else {
        tokens.clear()
        onSessionFailure?.('expired')
      }
    }
    throw refreshError.code === 'SESSION_REFRESH_UNCERTAIN' || axios.isCancel(cause) ? cause : failure
  }

  if (generation !== tokens.generation() || original.signal?.aborted) throw new axios.CanceledError('The request was canceled.')
  if (!safeMethods.has(original.method ?? '') && !revocationRequest) {
    throw Object.assign(new Error('Your session was refreshed. Try the action again.'), {
      status: 401, code: 'SESSION_REFRESHED_RETRY', requestId: failure.requestId,
    })
  }
  original.replayed = true
  return api(original)
})

const statusMessages: Record<number, string> = {
  400: 'Please check your information.',
  401: 'Your session has expired. Sign in again.',
  403: 'You do not have permission for this action.',
  404: 'This item is unavailable.',
  409: 'This action conflicts with the current state.',
  422: 'Please check the form fields.',
  429: 'Too many requests. Try again later.',
  500: 'The service encountered an error.',
  502: 'The service is temporarily unavailable.',
  503: 'The service is temporarily unavailable.',
}
const codeMessages = new Map([
  ['INVALID_CREDENTIALS', 'The email or password is incorrect.'],
  ['DELIVERY_UNAVAILABLE', 'Invitation delivery is unavailable. Try again later.'],
])

export function normalizeError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Unexpected error')
  const body = error.response?.data as { error?: string | { code?: string }; requestId?: string } | undefined
  const rawCode = typeof body?.error === 'string' ? body.error : body?.error?.code
  const code = typeof rawCode === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(rawCode) ? rawCode : undefined
  const status = error.response?.status
  const rawRequestId = body?.requestId ?? error.response?.headers?.['x-request-id']
  const requestId = typeof rawRequestId === 'string' && /^[\w.-]{1,128}$/.test(rawRequestId) ? rawRequestId : undefined
  const rejectedLogin = status === 401 && error.config?.url === path('/auth/login')
  const message = (rejectedLogin && 'The email or password is incorrect.') || (code && codeMessages.get(code)) ||
    (status ? statusMessages[status] || 'The service encountered an error.' :
      error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' ? 'The request timed out. Try again.' :
        axios.isCancel(error) ? 'The request was canceled.' : 'Could not connect to the service.')
  return Object.assign(new Error(message), { status, code, requestId })
}

export const path = (suffix: string) => `${apiConfig.apiVersion}${suffix.startsWith('/') ? suffix : `/${suffix}`}`

export function unwrap<T>(response: { data: unknown }): T {
  const body = response.data
  if (!body || typeof body !== 'object' || !Object.hasOwn(body, 'data')) {
    throw Object.assign(new Error('The service returned an unexpected response.'), { code: 'INVALID_RESPONSE' })
  }
  return (body as { data: T }).data
}
