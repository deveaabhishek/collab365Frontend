import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { rolePath, type UserRole } from '../../src/constants/roles'
import { destinationHref, staffDestinations } from '../../src/features/staff-shared/staff-routes'

async function mockSuperAdminApi(page: Page, { role = 'SUPER_ADMIN', countUnavailable = false, mfaRequired = false }: {
  role?: UserRole
  countUnavailable?: boolean
  mfaRequired?: boolean
} = {}) {
  const adminRequests: string[] = []
  let unreadCount = 2
  let countRequests = 0
  await page.route('http://127.0.0.1:3000/**', async route => {
    const request = route.request()
    const pathname = new URL(request.url()).pathname
    if (pathname.startsWith('/api/v1/admin/')) adminRequests.push(`${request.method()} ${pathname}`)
    const headers = { 'access-control-allow-origin': request.headers()['origin'] ?? '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'content-type': 'application/json' }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers, body: '' })
    if (pathname === '/api/v1/notifications/read-all') {
      unreadCount = 0
      return route.fulfill({ status: 204, headers, body: '' })
    }
    if (pathname === '/api/v1/notifications/unread-count') {
      countRequests += 1
      if (countUnavailable) return route.fulfill({ status: 503, headers, json: { error: 'UNAVAILABLE' } })
    }
    const login = mfaRequired ? { next: 'MFA_CHALLENGE_REQUIRED', challengeToken: 'mock-mfa' }
      : { accessToken: 'mock-access', refreshToken: 'mock-refresh' }
    const data = pathname === '/api/v1/auth/login' ? login
      : pathname === '/api/v1/me' ? { id: 'mock-user', displayName: 'Test Admin', activeRole: role, roles: [role] }
      : pathname === '/api/v1/notifications/unread-count' ? { count: unreadCount }
      : pathname === '/api/v1/sessions/current' ? { id: 'mock-session' }
      : pathname === '/api/v1/auth/mfa/status' ? { status: 'ENROLLED' }
      : pathname === '/api/v1/roles/me' ? { roles: ['SUPER_ADMIN'] }
      : pathname === '/api/v1/roles/active' ? { role: 'SUPER_ADMIN' }
      : pathname === '/api/v1/categories' ? { items: [] }
      : {}
    await route.fulfill({ status: 200, headers, body: JSON.stringify(pathname.startsWith('/health') ? { status: 'ok' } : { data }) })
  })
  return { adminRequests, countRequests: () => countRequests }
}

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('admin@example.test')
  await page.getByLabel('Password').fill('mock-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
}

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Workspace sections' })
const invitationPath = `${rolePath.SUPER_ADMIN}/invitations`

test('invitation center reviews all nine types without requesting or collecting invitation data', async ({ page }, testInfo) => {
  await mockSuperAdminApi(page)
  const invitationRequests: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/api/') && (/invitations?|\/auth\/register|\/auth\/switch-role/.test(url.pathname))) {
      invitationRequests.push(url.pathname)
    }
  })
  await signIn(page)
  await sidebar(page).getByRole('button', { name: 'Staff Management' }).click()
  const link = sidebar(page).getByRole('link', { name: 'Invitations & Onboarding' })
  await expect(link).toHaveAccessibleDescription('Backend pending')
  await link.click()
  await expect(page).toHaveURL(invitationPath)
  await expect(link).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: 'Platform invitations unavailable' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send invitation' })).toBeDisabled()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByText('Unavailable', { exact: true })).toHaveCount(6)

  const picker = page.getByLabel('Review invitation types')
  expect(await picker.locator('optgroup').evaluateAll(groups => groups.map(group => group.getAttribute('label'))))
    .toEqual(['Company Staff', 'Creators & Talent', 'Brands & Businesses'])
  await expect(picker.locator('option')).toHaveCount(9)
  const types = {
    ADMIN: 'Admin', TEAM_MANAGER: 'Team Manager', TEAM_MEMBER: 'Team Member',
    INFLUENCER: 'Influencer', INFLUENCER_MANAGER: 'Influencer Manager', BRAND_MANAGER: 'Brand Manager',
    BRAND: 'Brand', INDIVIDUAL: 'Individual', COMPANY: 'Company',
  }
  for (const [id, label] of Object.entries(types)) {
    await picker.selectOption(id)
    await expect(page.getByRole('heading', { name: `${label} details to confirm`, exact: true })).toBeVisible()
  }
  await expect(page.getByText('Authorized representative', { exact: true })).toBeVisible()
  await expect(page.getByText('Reporting Manager', { exact: true })).toHaveCount(0)
  await page.screenshot({ path: testInfo.outputPath('invitations-desktop.png'), animations: 'disabled' })
  await page.setViewportSize({ width: 390, height: 844 })
  const result = await new AxeBuilder({ page }).analyze()
  expect(result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) }))).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('invitations-mobile.png'), animations: 'disabled' })
  expect(invitationRequests).toEqual([])
})

test('invitation center requires authentication', async ({ page }) => {
  await page.goto(invitationPath)
  await expect(page).toHaveURL('/login')
  await expect(page.getByLabel('Review invitation types')).toHaveCount(0)
})

test('a Super Admin MFA challenge does not establish access to the invitation center', async ({ page }) => {
  await mockSuperAdminApi(page, { mfaRequired: true })
  await signIn(page)
  await expect(page.getByRole('heading', { name: 'Verify your identity' })).toBeVisible()
  await page.evaluate(path => {
    history.pushState({}, '', path)
    dispatchEvent(new PopStateEvent('popstate'))
  }, invitationPath)
  await expect(page).toHaveURL('/login')
  await expect(page.getByLabel('Review invitation types')).toHaveCount(0)
})

for (const role of ['ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER', 'INFLUENCER'] as const) {
  test(`${role} cannot access the invitation center`, async ({ page }) => {
    await mockSuperAdminApi(page, { role })
    await signIn(page)
    await expect(page).toHaveURL(rolePath[role])
    await page.evaluate(path => {
      history.pushState({}, '', path)
      dispatchEvent(new PopStateEvent('popstate'))
    }, invitationPath)
    await expect(page).toHaveURL('/forbidden')
    await expect(page.getByLabel('Review invitation types')).toHaveCount(0)
  })
}

test('Super Admin workspace uses documented account APIs and blocks pending management actions', async ({ page }) => {
  const { adminRequests } = await mockSuperAdminApi(page)
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/super-admin$/)
  await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
  await page.getByRole('button', { name: 'Collapse sidebar' }).click()
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.getByRole('button', { name: 'Expand sidebar' }).click()
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations.map(violation => ({ id: violation.id, nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }))).toEqual([])
  await sidebar(page).getByRole('button', { name: 'User Management' }).click()
  await sidebar(page).getByRole('link', { name: 'All users' }).click()
  await expect(page.getByRole('heading', { name: 'Authorized admin API required' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Add new' })).toBeDisabled()
  await sidebar(page).getByRole('button', { name: 'System & Security' }).click()
  await sidebar(page).getByRole('link', { name: 'System health' }).click()
  await expect(page.getByRole('heading', { name: 'System health' }).last()).toBeVisible()
  await expect(page.getByText('/health/ready')).toBeVisible()
  await sidebar(page).getByRole('button', { name: 'Staff Management' }).click()
  await sidebar(page).getByRole('link', { name: 'Roles and permissions' }).click()
  await expect(page.getByText('SUPER_ADMIN', { exact: true }).last()).toBeVisible()
  await sidebar(page).getByRole('button', { name: 'System & Security' }).click()
  await page.getByRole('link', { name: 'Categories', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Published categories' })).toBeVisible()
  expect(adminRequests).toEqual([])
})

test('mobile drawer contains focus, locks scrolling, and closes on Escape or navigation', async ({ page }, testInfo) => {
  await mockSuperAdminApi(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)
  await expect(page).toHaveURL(/\/staff\/super-admin$/)
  await expect(page.getByRole('heading', { name: 'Platform control center' })).toBeVisible()
  const open = page.getByRole('button', { name: 'Open menu' })
  await open.click()
  await expect(page.getByRole('dialog', { name: 'Super Admin navigation' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused()
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('link', { name: 'Collabs Moves 365 home' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(sidebar(page)).not.toBeVisible()
  await expect(open).toBeFocused()
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  await open.click()
  await sidebar(page).getByRole('button', { name: 'User Management' }).click()
  await sidebar(page).getByRole('button', { name: 'Creators & Influencers' }).click()
  await expect(sidebar(page).getByRole('button', { name: 'Overview' })).toHaveAttribute('aria-expanded', 'false')
  await page.screenshot({ path: testInfo.outputPath('sidebar-mobile.png'), animations: 'disabled' })
  const mobileAccessibility = await new AxeBuilder({ page }).analyze()
  expect(mobileAccessibility.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(node => node.target) }))).toEqual([])
  await sidebar(page).getByRole('link', { name: 'Influencers', exact: true }).click()
  await expect(page).toHaveURL(/\/modules\/influencers$/)
  await expect(sidebar(page)).not.toBeVisible()
  await expect(open).toBeFocused()
  await open.click()
  await expect(sidebar(page).getByRole('link', { name: 'Influencers', exact: true })).toHaveAttribute('aria-current', 'page')
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
})

test('all routes remain linked and nested navigation works with keyboard and scrolling', async ({ page }, testInfo) => {
  await mockSuperAdminApi(page)
  await page.setViewportSize({ width: 1440, height: 800 })
  await signIn(page)
  const nav = sidebar(page)
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  expect((await nav.locator('a').evaluateAll((links) => links.map((link) => link.getAttribute('href')))).sort())
    .toEqual(staffDestinations.SUPER_ADMIN.map((route) => destinationHref(rolePath.SUPER_ADMIN, route)).sort())
  const overview = nav.getByRole('button', { name: 'Overview' })
  const users = nav.getByRole('button', { name: 'User Management' })
  const staff = nav.getByRole('button', { name: 'Staff Management' })
  const business = nav.getByRole('button', { name: 'Business Management' })
  await users.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('User Management')
  await overview.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('Overview')
  await staff.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('Staff Management')
  await business.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('Business Management')
  await business.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveCount(0)
  const businessPanel = nav.locator('#staff-nav-business-management')
  await expect(businessPanel).toHaveCSS('height', '0px')
  await expect(businessPanel).toHaveCSS('transition-duration', '0.2s, 0.2s')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(businessPanel).toHaveCSS('transition-duration', '0s')
  await page.emulateMedia({ reducedMotion: 'no-preference' })

  await users.focus()
  await page.keyboard.press('Enter')
  const creators = nav.getByRole('button', { name: 'Creators & Influencers' })
  const brands = nav.getByRole('button', { name: 'Brands & Businesses' })
  await creators.focus()
  await page.keyboard.press('Space')
  await expect(creators).toHaveAttribute('aria-expanded', 'true')
  await brands.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText(['User Management', 'Brands & Businesses'])
  await brands.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('User Management')
  await creators.click()
  const influencer = nav.getByRole('link', { name: 'Influencers', exact: true })
  await influencer.click()
  await expect(influencer).toHaveAttribute('aria-current', 'page')
  await expect(users).toHaveAttribute('aria-expanded', 'true')
  await expect(creators).toHaveAttribute('aria-expanded', 'true')
  await page.mouse.move(400, 80)
  await page.screenshot({ path: testInfo.outputPath('sidebar-desktop.png'), animations: 'disabled' })
  await users.click()
  await expect(nav.getByRole('button', { expanded: true })).toHaveCount(0)
  await page.evaluate(() => {
    history.replaceState({ ...history.state, key: 'same-page-query' }, '', '?view=directory')
    dispatchEvent(new PopStateEvent('popstate'))
  })
  await expect(page).toHaveURL(/\?view=directory$/)
  await expect(nav.getByRole('button', { expanded: true })).toHaveCount(0)
  await page.goBack()
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { expanded: true })).toHaveText('Overview')
  await page.goForward()
  await expect(influencer).toHaveAttribute('aria-current', 'page')
  await expect(nav.getByRole('button', { expanded: true })).toHaveText(['User Management', 'Creators & Influencers'])
  await page.setViewportSize({ width: 1440, height: 440 })
  const system = nav.getByRole('button', { name: 'System & Security' })
  await system.click()
  await expect(system).toBeInViewport({ ratio: 1 })
  await nav.getByRole('button', { name: 'My Account' }).click()
  const header = page.getByRole('link', { name: 'Collabs Moves 365 home' })
  const headerTop = (await header.boundingBox())?.y
  const footer = page.getByRole('button', { name: 'Sign out' })
  const footerTop = (await footer.boundingBox())?.y
  const scrollBefore = await nav.evaluate((element) => element.scrollTop)
  await nav.hover()
  await page.mouse.wheel(0, 800)
  await expect.poll(() => nav.evaluate((element) => element.scrollTop)).toBeGreaterThan(scrollBefore)
  await expect(nav.getByRole('link', { name: 'My account and sessions' })).toBeInViewport()
  expect((await header.boundingBox())?.y).toBe(headerTop)
  expect((await footer.boundingBox())?.y).toBe(footerTop)
  for (const width of [320, 767, 768, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `horizontal overflow at ${width}px`).toBe(false)
    if (width === 768) {
      await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible()
      await expect(users).toHaveAttribute('title', 'User Management')
      await page.screenshot({ path: testInfo.outputPath('sidebar-tablet.png'), animations: 'disabled' })
    }
  }
})

test('unread badge shares the account query and updates to zero after marking notifications read', async ({ page }) => {
  const { countRequests } = await mockSuperAdminApi(page)
  await signIn(page)
  const nav = sidebar(page)
  await nav.getByRole('button', { name: 'System & Security' }).click()
  await nav.getByRole('button', { name: 'My Account' }).click()
  const link = nav.getByRole('link', { name: 'My notifications' })
  await expect(link).toHaveAccessibleDescription('2 unread notifications')
  await link.click()
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toBeEnabled()
  expect(countRequests()).toBe(1)
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await expect(link).toHaveAccessibleDescription('0 unread notifications')
  await expect(link).toContainText('0')
  expect(countRequests()).toBe(2)
})

test('an unavailable unread count remains distinct from zero', async ({ page }) => {
  await mockSuperAdminApi(page, { countUnavailable: true })
  await signIn(page)
  const nav = sidebar(page)
  await nav.getByRole('button', { name: 'System & Security' }).click()
  await nav.getByRole('button', { name: 'My Account' }).click()
  const link = nav.getByRole('link', { name: 'My notifications' })
  await expect(link).toHaveAccessibleDescription('Unread count unavailable')
  await expect(link).toContainText('—')
})

for (const role of ['ADMIN', 'TEAM_MEMBER'] as const) {
  test(`${role} cannot use a direct link to Super Admin staff management`, async ({ page }) => {
    await mockSuperAdminApi(page, { role })
    await signIn(page)
    await expect(page).toHaveURL(rolePath[role])
    await page.evaluate(() => {
      history.pushState({}, '', '/staff/super-admin/modules/administrators')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await expect(page).toHaveURL('/forbidden')
    await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible()
  })
}
