import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { createServer as createViteServer } from 'vite'
import { test, expect } from '@playwright/test'

const credentials = { email: 'origin-check@example.test', password: 'isolated-test-password' }
const profileText = 'Profile saved through the configured origin'
const accessToken = 'isolated-access'

async function body(request: IncomingMessage) {
  let json = ''
  for await (const chunk of request) json += chunk
  return JSON.parse(json) as unknown
}

for (const originLabel of ['first origin', 'replacement origin']) {
  test(`configuration-only switch exercises the application against the ${originLabel}`, async ({ page }, testInfo) => {
    const received: { method?: string; path: string; bearer?: string; query: string; body?: unknown }[] = []
    let frontendOrigin = ''
    let biography = 'Original test biography'
    let patchCount = 0

    async function handle(request: IncomingMessage, response: ServerResponse) {
      response.setHeader('Access-Control-Allow-Origin', frontendOrigin)
      response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type')
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS')
      response.setHeader('Content-Type', 'application/json')
      const send = (status: number, data: unknown) => { response.writeHead(status).end(JSON.stringify(data)) }
      if (request.method === 'OPTIONS') return response.writeHead(204).end()

      const url = new URL(request.url ?? '/', 'http://loopback.test')
      const entry = {
        method: request.method,
        path: url.pathname,
        bearer: request.headers.authorization,
        query: url.search,
        body: request.method === 'POST' || request.method === 'PATCH' ? await body(request) : undefined,
      }
      received.push(entry)
      if (url.pathname === '/api/v1/auth/login') {
        return send(200, { data: { accessToken, refreshToken: 'isolated-refresh' } })
      }
      if (entry.bearer !== `Bearer ${accessToken}`) return send(401, { error: 'UNAUTHORIZED' })
      switch (url.pathname) {
        case '/api/v1/me':
          return send(200, { data: { displayName: 'Origin Check', activeRole: 'INDIVIDUAL', roles: ['INDIVIDUAL'] } })
        case '/api/v1/individuals/me/dashboard':
          return send(200, { data: {} })
        case '/api/v1/onboarding/progress':
          return send(200, { data: { percent: 25 } })
        case '/api/v1/notifications/unread-count':
          return send(200, { data: { count: 0 } })
        case '/api/v1/notifications':
          return send(200, { data: { items: url.searchParams.get('page') === '1'
            ? Array.from({ length: 20 }, (_, index) => ({ id: `notice-${index}`, title: `Test notification ${index}` }))
            : [] } })
        case '/api/v1/notifications/preferences':
          return send(200, { data: { items: [] } })
        case '/api/v1/individuals/me':
          if (request.method === 'PATCH') {
            patchCount += 1
            if (patchCount === 1) return send(422, { error: { code: 'INVALID_BIOGRAPHY', message: 'Internal debug value' }, requestId: 'test-request-422' })
            biography = (entry.body as { biography: string }).biography
          }
          return send(200, { data: { biography } })
        default:
          return send(404, { error: 'NOT_FOUND' })
      }
    }

    const backend = createHttpServer((request, response) => {
      handle(request, response).catch(() => { response.writeHead(500).end() })
    })
    await new Promise<void>((resolve, reject) => backend.once('error', reject).listen(0, '127.0.0.1', resolve))
    const address = backend.address()
    if (!address || typeof address === 'string') throw new Error('Test API did not bind a TCP port.')
    let frontend: Awaited<ReturnType<typeof createViteServer>> | undefined
    const previousOrigin = process.env.VITE_API_BASE_URL
    const previousVersion = process.env.VITE_API_VERSION
    try {
      process.env.VITE_API_BASE_URL = `http://127.0.0.1:${address.port}`
      process.env.VITE_API_VERSION = '/api/v1'
      frontend = await createViteServer({
        mode: 'development',
        cacheDir: testInfo.outputPath('vite-cache'),
        server: { host: '127.0.0.1', port: 0, strictPort: true, watch: null },
      })
      await frontend.listen()
      const listenAddress = frontend.httpServer?.address()
      if (!listenAddress || typeof listenAddress === 'string') throw new Error('Test frontend did not bind a TCP port.')
      frontendOrigin = `http://127.0.0.1:${listenAddress.port}`
      await page.goto(`${frontendOrigin}/login`)
      await page.getByLabel('Email').fill(credentials.email)
      await page.getByLabel('Password', { exact: true }).fill(credentials.password)
      await page.getByRole('button', { name: 'Sign in' }).click()
      await expect(page).toHaveURL(`${frontendOrigin}/dashboard/individual`)
      const main = page.getByRole('main')
      await expect(main.getByRole('link', { name: /25% complete/ })).toBeVisible()
      await main.getByRole('link', { name: /Notifications/ }).click()
      await page.getByRole('button', { name: 'Next' }).click()
      await expect(page.getByText('No notifications on this page.')).toBeVisible()
      await page.goto(`${frontendOrigin}/login`)
      await page.getByLabel('Email').fill(credentials.email)
      await page.getByLabel('Password', { exact: true }).fill(credentials.password)
      await page.getByRole('button', { name: 'Sign in' }).click()
      await main.getByRole('link', { name: /Personal profile/ }).click()
      await expect(page.getByText('Original test biography')).toBeVisible()
      const biographyInput = page.getByLabel('New biography')
      await biographyInput.fill(profileText)
      await page.getByRole('button', { name: 'Update biography' }).click()
      await expect(page.getByText('Please check the form fields.')).toBeVisible()
      await expect(page.getByText('Internal debug value')).toHaveCount(0)
      await expect(biographyInput).toHaveValue(profileText)
      await page.getByRole('button', { name: 'Update biography' }).click()
      await expect(page.getByRole('paragraph').filter({ hasText: profileText })).toBeVisible()

      expect(received).toEqual(expect.arrayContaining([
        expect.objectContaining({ method: 'POST', path: '/api/v1/auth/login', body: credentials, bearer: undefined }),
        expect.objectContaining({ method: 'GET', path: '/api/v1/me', bearer: `Bearer ${accessToken}` }),
        expect.objectContaining({ method: 'GET', path: '/api/v1/individuals/me/dashboard', bearer: `Bearer ${accessToken}` }),
        expect.objectContaining({ method: 'GET', path: '/api/v1/notifications', query: '?page=2', bearer: `Bearer ${accessToken}` }),
        expect.objectContaining({ method: 'PATCH', path: '/api/v1/individuals/me', body: { biography: profileText }, bearer: `Bearer ${accessToken}` }),
      ]))
      expect(patchCount).toBe(2)
    } finally {
      await frontend?.close()
      backend.closeAllConnections()
      await new Promise<void>(resolve => backend.close(() => resolve()))
      if (previousOrigin === undefined) delete process.env.VITE_API_BASE_URL
      else process.env.VITE_API_BASE_URL = previousOrigin
      if (previousVersion === undefined) delete process.env.VITE_API_VERSION
      else process.env.VITE_API_VERSION = previousVersion
    }
  })
}
