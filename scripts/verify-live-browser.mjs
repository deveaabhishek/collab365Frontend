/* global process */
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { chromium, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const vaultPath = process.env.IM365_TEST_VAULT
if (!vaultPath) throw new Error('Set IM365_TEST_VAULT to an approved local test-account vault path')
const frontend = new URL(process.env.IM365_TEST_FRONTEND_ORIGIN ?? 'http://localhost:3000')
const api = new URL(process.env.IM365_TEST_LOCAL_API_ORIGIN ?? 'http://127.0.0.1:3000')
const loopback = new Set(['localhost', '127.0.0.1', '[::1]'])
if (!loopback.has(frontend.hostname) || !loopback.has(api.hostname) || frontend.origin === api.origin) {
  throw new Error('Use distinct loopback frontend and backend origins with the local test vault.')
}
const vault = JSON.parse(readFileSync(vaultPath, 'utf8'))
const browser = await chromium.launch()
try {
  for (const role of ['INDIVIDUAL', 'INFLUENCER']) {
    const account = vault.accounts.find((entry) => entry.role === role && entry.status === 'CREATED')
    if (!account) throw new Error(`${role} test account unavailable`)
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.route('**/api/v1/auth/login', route => new URL(route.request().url()).origin === api.origin ? route.continue() : route.abort())
    await page.goto(new URL('/login', frontend).href)
    await page.getByLabel('Email').fill(account.email)
    await page.getByLabel('Password').fill(account.password)
    let loginResponse = page.waitForResponse((response) => response.url().endsWith('/api/v1/auth/login') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Sign in' }).click()
    let result = await loginResponse
    if (result.status() === 429) {
      const retrySeconds = Math.min(90, Math.max(1, Number(result.headers()['retry-after']) || 60))
      await page.waitForTimeout((retrySeconds + 1) * 1000)
      loginResponse = page.waitForResponse((response) => response.url().endsWith('/api/v1/auth/login') && response.request().method() === 'POST')
      await page.getByRole('button', { name: 'Sign in' }).click()
      result = await loginResponse
    }
    if (!result.ok()) throw new Error(`${role} login HTTP ${result.status()}`)
    try { await page.waitForURL(role === 'INDIVIDUAL' ? /\/dashboard\/individual$/ : /\/dashboard\/influencer$/, { timeout: 15_000 }) }
    catch { throw new Error(`${role} login did not reach the expected dashboard`) }
    try { await page.locator('main h1').filter({ hasText: /^Welcome,/ }).waitFor({ timeout: 15_000 }) }
    catch { throw new Error(`${role} dashboard did not render`) }
    const accessibility = await new AxeBuilder({ page }).analyze()
    if (accessibility.violations.length) throw new Error(`${role} dashboard accessibility: ${accessibility.violations.map((item) => `${item.id} (${item.nodes.map((node) => node.target.join(' ')).join(', ')})`).join(', ')}`)
    await page.getByRole('link', { name: 'Profile', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible()
    if (role === 'INDIVIDUAL') await expect(page.getByText('Local frontend verification profile updated.')).toBeVisible()
    else await expect(page.getByText('Frontend Test Creator')).toBeVisible()
    const profileAccessibility = await new AxeBuilder({ page }).analyze()
    if (profileAccessibility.violations.length) throw new Error(`${role} profile accessibility: ${profileAccessibility.violations.map((item) => `${item.id} (${item.nodes.map((node) => node.target.join(' ')).join(', ')})`).join(', ')}`)
    const logoutResponse = page.waitForResponse((response) => response.url().endsWith('/api/v1/auth/logout') && response.request().method() === 'POST')
    await page.getByTitle('Sign out').click()
    if (!(await logoutResponse).ok()) throw new Error(`${role} logout API failed`)
    await expect(page).toHaveURL(/\/login$/)
    process.stdout.write(`${role}: live browser login, profile and logout passed\n`)
    await context.close()
  }
} finally {
  await browser.close()
}
