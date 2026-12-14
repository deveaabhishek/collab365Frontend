import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '../config/env'
import { tokens } from './token-manager'

export type ApiError = Error & { status?: number; code?: string; requestId?: string }
export const publicClient = axios.create({ baseURL: env.apiBaseUrl, timeout: 15000 })
export const api = axios.create({ baseURL: env.apiBaseUrl, timeout: 15000 })
publicClient.interceptors.response.use((response) => response, (error: unknown) => Promise.reject(normalizeError(error)))

api.interceptors.request.use((config) => {
  const token = tokens.getAccess()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshPromise: Promise<void> | null = null
let onSessionExpired: (() => void) | undefined
export function setSessionExpiredHandler(handler: () => void) { onSessionExpired = handler }

async function refreshOnce() {
  const refreshToken = tokens.getRefresh()
  if (!refreshToken) throw new Error('Session expired')
  const response = await publicClient.post(`${env.apiVersion}/auth/refresh`, { refreshToken })
  const data = response.data?.data
  if (typeof data?.accessToken !== 'string' || typeof data?.refreshToken !== 'string') throw new Error('Invalid refresh response')
  tokens.set({ accessToken: data.accessToken, refreshToken: data.refreshToken })
}

api.interceptors.response.use((response) => response, async (error: AxiosError) => {
  const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined
  if (error.response?.status === 401 && original && !original._retried && tokens.getRefresh()) {
    original._retried = true
    try {
      refreshPromise ??= refreshOnce().finally(() => { refreshPromise = null })
      await refreshPromise
      original.headers.Authorization = `Bearer ${tokens.getAccess()}`
      return api(original)
    } catch {
      tokens.clear()
      onSessionExpired?.()
    }
  }
  return Promise.reject(normalizeError(error))
})

export function normalizeError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error : new Error('Unexpected error')
  const body = error.response?.data as { error?: string | { code?: string; message?: string }; requestId?: string; message?: string } | undefined
  const code = typeof body?.error === 'string' ? body.error : body?.error?.code
  const status = error.response?.status
  const fallback: Record<number, string> = { 400: 'Please check your information.', 401: 'Your session has expired. Sign in again.', 403: 'You do not have permission for this action.', 404: 'This item is unavailable.', 409: 'This action conflicts with the current state.', 422: 'Please check the form fields.', 429: 'Too many requests. Try again later.', 500: 'The service encountered an error.', 503: 'The service is temporarily unavailable.' }
  const message = body?.message || (typeof body?.error === 'object' ? body.error.message : undefined) || (status ? fallback[status] : 'Could not connect to the service.') || 'Request failed'
  const requestId = body?.requestId || error.response?.headers?.['x-request-id']
  return Object.assign(new Error(message), { status, code, requestId })
}

export const path = (suffix: string) => `${env.apiVersion}${suffix.startsWith('/') ? suffix : `/${suffix}`}`
export const unwrap = <T>(response: { data: { data?: T } }): T => response.data.data as T
