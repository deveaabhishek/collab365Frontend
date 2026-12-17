type PublicEnvironment = Record<string, string | undefined>

const originVariables = {
  local: 'VITE_API_BASE_URL',
  staging: 'VITE_STAGING_API_BASE_URL',
  production: 'VITE_PRODUCTION_API_BASE_URL',
} as const

export function resolveApiConfig(mode: string, values: PublicEnvironment) {
  const environment = mode === 'development' || mode === 'test' ? 'local' : mode
  if (environment !== 'local' && environment !== 'staging' && environment !== 'production') {
    throw new Error('Choose development, staging, or production mode.')
  }
  const variable = originVariables[environment]
  const configured = values[variable]?.trim() || (environment === 'local' ? 'http://127.0.0.1:3000' : '')
  const origin = URL.canParse(configured) ? new URL(configured) : null
  if (!origin || !['https:', 'http:'].includes(origin.protocol) ||
      origin.username || origin.password || origin.pathname !== '/' || /[?#]/.test(configured)) {
    throw new Error(`${variable} must be an HTTP(S) origin without a path, query, or credentials.`)
  }
  const host = origin.hostname.replace(/\.$/, '')
  const loopback = host === 'localhost' || host.endsWith('.localhost') || /^127(?:\.\d{1,3}){3}$/.test(host) ||
    ['[::1]', '[::]', '0.0.0.0'].includes(host) || host.startsWith('[::ffff:7f')
  if (environment === 'local' && origin.protocol !== 'https:' && !loopback) {
    throw new Error(`${variable} must use HTTPS for a non-loopback API.`)
  }
  if (environment !== 'local' && (origin.protocol !== 'https:' || loopback)) {
    throw new Error(`${variable} must be a non-loopback HTTPS origin.`)
  }

  const apiVersion = `/${(values.VITE_API_VERSION?.trim() || '/api/v1').replace(/^\/+|\/+$/g, '')}`
  if (!/^(\/[A-Za-z0-9_-]+)+$/.test(apiVersion)) throw new Error('VITE_API_VERSION must be an API path prefix.')
  const timeoutMs = Number(values.VITE_API_TIMEOUT_MS?.trim() || 15_000)
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120_000) {
    throw new Error('VITE_API_TIMEOUT_MS must be an integer from 1 to 120000.')
  }
  return {
    environment,
    mode: 'http',
    baseUrl: origin.origin,
    apiVersion,
    timeoutMs,
    withCredentials: false,
  } as const
}

export type ApiConfig = ReturnType<typeof resolveApiConfig>
