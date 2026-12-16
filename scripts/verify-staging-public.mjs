import { resolveConfig } from 'vite'
import process from 'node:process'
import { URL } from 'node:url'

async function verify() {
  // Resolve the same configuration that Vite injects into the staging artifact.
  const config = await resolveConfig({ mode: 'staging' }, 'serve')
  const api = JSON.parse(config.define.__CM365_API_CONFIG__)
  if (api.environment !== 'staging') throw new Error('A staging configuration is required.')

  const configuredFrontend = process.env.IM365_STAGING_FRONTEND_ORIGIN?.trim()
  const frontend = configuredFrontend && URL.canParse(configuredFrontend) ? new URL(configuredFrontend) : null
  if (configuredFrontend && (!frontend || frontend.protocol !== 'https:' ||
      frontend.username || frontend.password || frontend.pathname !== '/' || /[?#]/.test(configuredFrontend))) {
    throw new Error('IM365_STAGING_FRONTEND_ORIGIN must be an HTTPS origin.')
  }

  const request = (path, method = 'GET', headers = {}) => globalThis.fetch(new URL(path, api.baseUrl), {
    method,
    headers: { Accept: 'application/json', ...(frontend ? { Origin: frontend.origin } : {}), ...headers },
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(api.timeoutMs),
  })
  const health = response => typeof response?.status === 'string'
  const collection = response => Array.isArray(response?.data) || ['items', 'results', 'categories', 'roles']
    .some(key => Array.isArray(response?.data?.[key]))
  const probes = [
    ['/health', health],
    ['/health/live', health],
    ['/health/ready', health],
    [`${api.apiVersion}/roles/public`, collection],
    [`${api.apiVersion}/categories?page=1&pageSize=1`, collection],
  ]
  let failures = 0

  for (const [path, validate] of probes) {
    try {
      const response = await request(path)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      if (!(response.headers.get('content-type') ?? '').toLowerCase().includes('application/json')) {
        throw new Error('Expected a JSON response')
      }
      if (!validate(await response.json().catch(() => null))) throw new Error('Unexpected response shape')
      if (frontend && response.headers.get('access-control-allow-origin') !== frontend.origin) {
        throw new Error('The configured frontend origin is missing from the CORS response')
      }
      process.stdout.write(`PASS GET ${path}\n`)
    } catch (error) {
      failures += 1
      const reason = error instanceof TypeError ? 'Connection failed or redirect rejected'
        : error.name === 'TimeoutError' ? 'Request timed out' : error.message
      process.stderr.write(`FAIL GET ${path} — ${reason}\n`)
    }
  }

  if (frontend) {
    const path = `${api.apiVersion}/me`
    try {
      const response = await request(path, 'OPTIONS', {
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      })
      const methods = response.headers.get('access-control-allow-methods')?.toUpperCase().split(/\s*,\s*/) ?? []
      const headers = response.headers.get('access-control-allow-headers')?.toLowerCase().split(/\s*,\s*/) ?? []
      if (!response.ok || response.headers.get('access-control-allow-origin') !== frontend.origin ||
          !methods.includes('GET') || !headers.includes('authorization')) {
        throw new Error('Invalid Authorization preflight')
      }
      process.stdout.write(`PASS OPTIONS ${path} — Authorization preflight\n`)
    } catch {
      failures += 1
      process.stderr.write(`FAIL OPTIONS ${path} — Authorization preflight did not pass\n`)
    }
  } else {
    process.stdout.write('CORS was not checked. Set IM365_STAGING_FRONTEND_ORIGIN to the approved frontend origin.\n')
  }

  process.stdout.write('Public preflight only. Authenticated acceptance and current route verification require separate evidence.\n')
  if (failures) process.exitCode = 1
}

try {
  await verify()
} catch (error) {
  const reason = typeof error?.message === 'string' && error.message.startsWith('IM365_STAGING_FRONTEND_ORIGIN')
    ? error.message : 'Set VITE_STAGING_API_BASE_URL to the approved staging HTTPS origin and check the API configuration.'
  process.stderr.write(`Staging preflight blocked. ${reason}\n`)
  process.exitCode = 2
}
