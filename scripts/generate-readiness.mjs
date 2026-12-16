import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import './generate-api-matrix.mjs'

const read = file => readFileSync(file, 'utf8')
const endpoints = JSON.parse(read('docs/api/API_INTEGRATION_MATRIX.json'))
const api = new Map(endpoints.map(endpoint => [endpoint.clientFunction, endpoint]))
const rolePaths = Object.fromEntries([...read('src/constants/roles.ts').matchAll(/^ {2}([A-Z_]+): '(\/[^']+)',/gm)]
  .map(([, role, path]) => [role, path]))
const features = []
const ui = {
  public: 'src/pages/public/',
  auth: 'src/pages/auth/',
  dashboard: 'src/pages/dashboard/',
  staff: 'src/pages/staff/',
}

function feature(featureId, featureName, frontendRoute, componentPath, status, options = {}) {
  const { methods = [], auth = 'Public', blocker = '', next = '', priority = 'P1', tests = 'Not individually exercised in this audit', authorizedElsewhere = false } = options
  const operations = methods.map(id => {
    const operation = api.get(id)
    if (!operation) throw new Error(`Unknown API mapping: ${id}`)
    return { method: operation.method, path: operation.endpoint, consumer: id, documentedMounted: true }
  })
  const frontendConnected = operations.length > 0 && !authorizedElsewhere && status !== 'BACKEND_ONLY'
  features.push({
    featureId, featureName, frontendRoute, componentPath,
    servicePath: operations.length ? 'src/api/endpoints.ts' : null,
    endpointMethod: operations.length === 1 ? operations[0].method : null,
    endpointPath: operations.length === 1 ? operations[0].path : null,
    endpoints: operations, backendMounted: null, frontendConnected,
    backendStatus: operations.length ? 'DOCUMENTED_BASELINE_CURRENT_MOUNT_UNVERIFIED' :
      ['FRONTEND_ONLY', 'MISSING', 'BLOCKED_BY_EXTERNAL_SERVICE'].includes(status) ? 'NO_MATCHING_BASELINE_OPERATION' : 'NOT_APPLICABLE',
    status, auth, database: operations.length ? 'Backend persistence expected when applicable; current dependencies unverified' : 'No API data',
    authVerified: false, contractTested: status !== 'BACKEND_ONLY' && operations.some(operation => api.get(operation.consumer).controlledTest !== null),
    endToEndVerified: false, environmentReady: false, productionReady: false,
    tests, blockers: blocker ? [blocker] : [], nextActions: next ? [next] : [], priority,
  })
}

const pending = 'No authorized data or write API in the documented baseline or tracker.'
const verify = 'Validate the current mounted contract, authorization, and responses against an isolated real backend.'
const http = { tests: 'Controlled HTTP browser fixture; current live verification pending' }
const accountTests = 'Browser role-boundary regression and isolated sign-in, role switch and revocation contracts. Live grants unverified.'

feature('home', 'Landing page and sign-up navigation', '/', ui.public + 'HomePage.tsx', 'VERIFIED_COMPLETE',
  { tests: 'Browser navigation, images at eight viewports, and axe passed', priority: 'P3' })
feature('forbidden', 'Access denied route', '/forbidden', 'src/app/App.tsx', 'VERIFIED_COMPLETE',
  { tests: 'Browser role-denial tests passed; backend authorization separate', priority: 'P0' })
feature('not-found', 'Public catch-all', '*', 'src/app/App.tsx', 'IMPLEMENTED_UNVERIFIED',
  { next: 'Verify hosted SPA fallback and unknown route behavior.' })
feature('categories', 'Public catalogue list', '/categories', ui.public + 'CategoriesPage.tsx', 'IMPLEMENTED_UNVERIFIED',
  { methods: ['catalogApi.categories'], blocker: 'Current API offline; UI uses first catalogue page', next: verify, tests: 'Historical public HTTP evidence and mock staff catalog; live public test blocked' })
feature('category-detail', 'Public category detail', '/categories/:id', ui.public + 'CategoryPage.tsx', 'IMPLEMENTED_UNVERIFIED',
  { methods: ['catalogApi.category'], next: verify })
feature('public-influencer', 'Public creator profile and portfolio', '/influencers/:id', ui.public + 'PublicInfluencerPage.tsx', 'IMPLEMENTED_UNVERIFIED',
  { methods: ['influencerApi.publicProfile', 'influencerApi.publicPortfolio'], next: 'Verify public records and denied access to private profiles and assets.', tests: 'Historical private-profile 404 only' })
feature('registration', 'Marketplace registration', '/register', ui.auth + 'RegisterPage.tsx', 'IMPLEMENTED_UNVERIFIED',
  { methods: ['catalogApi.roles', 'authApi.register'], next: verify, priority: 'P0', tests: 'Isolated catalogue and registration payload verified, including exclusion of staff roles. Live registration unverified.' })
feature('login', 'Login and active-role routing', '/login', ui.auth + 'LoginPage.tsx', 'PARTIALLY_INTEGRATED',
  { methods: ['authApi.login', 'authApi.me', 'authApi.switchRole', 'authApi.logout', 'refreshOnce'], next: 'Verify public and MFA-authenticated login, refresh, role switch, logout, and denied paths against staging.', priority: 'P0', ...http })
feature('staff-mfa', 'Staff MFA enrollment, challenge and recovery', '/login', ui.auth + 'LoginPage.tsx', 'BLOCKED_BY_CONFIGURATION',
  { methods: ['authApi.enrollmentStart', 'authApi.enrollmentConfirm', 'authApi.challengeVerify', 'authApi.recoveryRequest', 'authApi.recoveryApprove', 'authApi.mfaStatus', 'authApi.factorReplace'],
    auth: 'Staff challenge or authorized staff', blocker: 'Current deployment encryption, issuer and enrolled staff accounts unverified; tracker reports local key setup', next: 'Verify enrollment, successful and denied challenges, single-use recovery, recent assurance and factor replacement.', priority: 'P0', tests: 'Isolated enrollment, invalid code and challenge completion to all four staff routes. Live MFA and recovery unverified.' })
feature('preview', 'Explicit offline staff preview', '/preview; /preview/{super-admin,admin,team-member} (+ shared child routes)', 'src/features/preview/PreviewLayout.tsx', 'MOCK_ONLY',
  { auth: 'Vite dev-only', blocker: 'Sample provider isolated from normal authenticated routes', tests: 'Production artifact check; no runtime fallback', priority: 'P3' })
feature('onboarding-root', 'Standalone onboarding overview API', null, null, 'BACKEND_ONLY', { methods: ['onboardingApi.get'], auth: 'Bearer', next: 'Per-role checklist and progress are already wired. Confirm need for separate overview UI.' })

for (const [role, base] of Object.entries(rolePaths)) {
  if (base.startsWith('/staff/')) continue
  const slug = role.toLowerCase().replaceAll('_', '-')
  const methods = ['notificationsApi.unreadCount', 'onboardingApi.progress']
  if (role === 'INDIVIDUAL') methods.push('individualApi.dashboard')
  if (role === 'INFLUENCER') methods.push('influencerApi.dashboard')
  feature(`${slug}-overview`, `${role} workspace`, base, ui.dashboard + 'OverviewPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods, next: 'Verify role-specific records and onboarding progress. Add only authorized aggregate contracts.',
    ...(role === 'INDIVIDUAL' ? http : { tests: 'Route guard covered; historical local login evidence' }),
  })
  const profileMethods = role === 'INDIVIDUAL' ? ['individualApi.get', 'individualApi.create', 'individualApi.update']
    : role === 'INFLUENCER' ? ['influencerApi.get', 'influencerApi.create', 'influencerApi.update', 'catalogApi.categories',
      ...endpoints.filter(endpoint => endpoint.clientFunction.startsWith('influencerApi.') && /categories|languages|pricing|availability|portfolio/i.test(endpoint.clientFunction) && !endpoint.clientFunction.includes('public')).map(endpoint => endpoint.clientFunction)] : []
  feature(`${slug}-profile`, `${role} profile route`, base + '/profile', ui.dashboard + 'ProfilePage.tsx',
    profileMethods.length ? 'PARTIALLY_INTEGRATED' : 'NOT_APPLICABLE', {
      auth: role, methods: profileMethods, blocker: profileMethods.length ? 'Current live writes and response shapes unverified; creator portfolio uses HTTPS links.' : 'Route guard denies this role.',
      next: profileMethods.length ? verify : 'Separate role-specific profile contract needed before adding access.',
      tests: role === 'INDIVIDUAL' ? http.tests : 'Historical self-profile operations for Influencer; other roles deliberately excluded',
    })
  const organizationAccess = ['BRAND', 'BRAND_MANAGER', 'COMPANY'].includes(role)
  feature(`${slug}-organizations`, `${role} organizations route`, base + '/organizations', ui.dashboard + 'OrganizationsPage.tsx',
    organizationAccess ? 'PARTIALLY_INTEGRATED' : 'NOT_APPLICABLE', {
      auth: role, methods: organizationAccess ? endpoints.filter(endpoint => endpoint.clientFunction.startsWith('organizationApi.')).map(endpoint => endpoint.clientFunction) : [],
      blocker: organizationAccess ? 'Organization delivery historically blocked; server scope and transfer acceptance unverified.' : 'Route guard denies this role.',
      next: organizationAccess ? 'Verify organization-specific object permissions and transfer lifecycle using test accounts.' : '',
    })
  feature(`${slug}-onboarding`, `${role} onboarding checklist`, base + '/onboarding', ui.dashboard + 'OnboardingPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: ['onboardingApi.role', 'onboardingApi.completeStep'],
    blocker: 'Backend evidence controls completion. Email/phone verification flows and manager profile setup are absent.',
    next: 'Verify role step policies and add missing fulfillment workflows.',
  })
}

const notificationMethods = endpoints.filter(endpoint => endpoint.clientFunction.startsWith('notificationsApi.')).map(endpoint => endpoint.clientFunction)
const settingsMethods = endpoints.filter(endpoint => /^(sessionsApi|rolesApi|privacyApi)\./.test(endpoint.clientFunction)).map(endpoint => endpoint.clientFunction)
for (const [role, base] of Object.entries(rolePaths)) {
  feature(`${base.slice(1).replaceAll('/', '-')}-notifications`, `${role} notifications`, base + '/notifications', ui.dashboard + 'NotificationsPage.tsx', 'PARTIALLY_INTEGRATED',
    { auth: role, methods: notificationMethods, tests: 'Controlled pagination, 403, and read-all count refresh; live writes unverified', next: verify })
  feature(`${base.slice(1).replaceAll('/', '-')}-settings`, `${role} account settings`, base + '/settings', ui.dashboard + 'SettingsPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: base.startsWith('/staff/') ? [...settingsMethods, 'authApi.mfaStatus', 'authApi.factorReplace', 'authApi.recoveryApprove', 'authApi.reauthenticate'] : settingsMethods,
    blocker: 'Conditional session revocation and staff MFA unverified. Privacy is read-only.', next: verify, tests: accountTests, priority: 'P0',
  })
}

const staff = {
  SUPER_ADMIN: ['super-admin', 'AdminModulePage', [['roles', 'RolesPage'], ['invitations', 'InvitationsPage'], ['categories', 'AdminCategoriesPage'], ['health', 'SystemHealthPage']]],
  ADMIN: ['admin', 'AdminModulePage', [['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage'], ['categories', 'AdminCategoriesPage'], ['health', 'SystemHealthPage']]],
  TEAM_MANAGER: ['team-manager', 'ModulePage', [['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage']]],
  TEAM_MEMBER: ['team-member', 'ModulePage', [['today', 'TodayPage'], ['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage']]],
}
for (const [role, [folder, detailPage, fixed]] of Object.entries(staff)) {
  const base = rolePaths[role]
  feature(`${folder}-dashboard`, `${role} dashboard`, base, ui.staff + folder + '/DashboardPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: ['sessionsApi.current', 'rolesApi.active', 'rolesApi.mine', 'healthApi.ready', 'authApi.mfaStatus'],
    blocker: 'Platform or assigned work aggregates are unavailable.', next: 'Mount scope-filtered metrics and verify dashboard totals.', tests: accountTests,
  })
  for (const [path, page] of fixed) {
    const data = {
      roles: ['rolesApi.mine', 'rolesApi.active'], permissions: ['rolesApi.mine', 'rolesApi.active'],
      categories: ['catalogApi.categories'], health: ['healthApi.health', 'healthApi.live', 'healthApi.ready'],
    }[path]
    const shared = path === 'categories' || path === 'health'
    feature(`${folder}-${path}`, `${role} ${path}`, base + '/' + path, ui.staff + (shared ? 'super-admin' : folder) + '/' + page + '.tsx',
      data ? path === 'roles' || path === 'permissions' ? 'PARTIALLY_INTEGRATED' : 'IMPLEMENTED_UNVERIFIED' : 'FRONTEND_ONLY', {
        auth: role, methods: data, blocker: !data ? pending : path === 'roles' || path === 'permissions' ? 'Own-role reads only. Action and scope contracts absent.' : '',
        next: path === 'invitations' ? 'See docs/super-admin/INVITATIONS_ONBOARDING.md.' : data ? verify : 'Define scoped feed and mount backend contract.',
        tests: accountTests,
      })
  }
  const source = read(`src/features/${folder}/capabilities.ts`)
  for (const [, slug, title, group, description] of source.matchAll(/module\('([^']+)', '([^']+)', '([^']+)', '([^']+)'/g)) {
    feature(`${folder}-module-${slug}`, `${role} · ${title}`, `${base}/modules/${slug}`, ui.staff + folder + '/' + detailPage + '.tsx', 'FRONTEND_ONLY',
      { auth: role, blocker: description, next: `Define scoped ${group.toLowerCase()} contract and wire authorized actions.`, tests: 'Navigation inventory coverage. Representative browser screens only.', priority: /user|staff|team/i.test(group) ? 'P1' : 'P2' })
  }
}

const absent = [
  ['waitlist', 'Waitlist'], ['password-reset', 'Password recovery and reset'], ['email-verification', 'Email and phone verification'],
  ['staff-promotion', 'Existing-user staff promotion and acceptance'], ['universal-acceptance', 'Public invitation acceptance and invitee registration'],
  ['manager-relationships', 'Creator and brand manager assignments'], ['department-management', 'Departments and staff assignments'],
  ['discovery', 'Marketplace Discover and search'], ['social-accounts', 'Social account linking'],
  ['social-analytics', 'Audience, performance and social analytics'], ['social-proof', 'Social account screenshot evidence'],
  ['media-kit', 'Media kit and sharing'], ['marketplace-campaigns', 'Marketplace campaigns, applications and proposals'],
  ['deals', 'Deal room and agreements'], ['marketplace-messages', 'Marketplace messaging'],
  ['website-analytics', 'Website analytics'], ['wallet', 'Credits and wallet'], ['affiliate-program', 'Affiliate programme'],
  ['sites-program', 'Free website and app services'], ['domains-email', 'Domain and email services'],
  ['creator-program', 'Creator Moves 365'], ['creator-assets', 'Creator images and videos'], ['prompt-library', 'Prompt library'],
  ['creator-partnerships', 'Creator partnerships and company collaboration'], ['sales-commissions', 'Sales commissions'],
  ['peak-divine', 'Peak Divine Productions'], ['music-videos', 'Music videos'], ['albums-songs', 'Albums and songs'],
  ['micro-dramas', 'Micro dramas'], ['realtime', 'Realtime updates'], ['platform-report-exports', 'Platform and administrative exports'],
]
for (const [id, title] of absent) {
  feature(id, title, null, null, 'MISSING', {
    auth: 'Workflow-specific authorization required', blocker: pending,
    next: 'See scope, dependencies and acceptance criteria in REMAINING_WORK_BACKLOG.md.',
    priority: /verification|password|promotion|acceptance/.test(id) ? 'P0' : 'P2',
  })
}
feature('org-invitation-delivery', 'Organization invitation delivery', '/dashboard/{brand,company,brand-manager}/organizations', ui.dashboard + 'OrganizationsPage.tsx', 'BLOCKED_BY_CONFIGURATION', {
  auth: 'Authorized organization member; recipient authenticated to accept', methods: ['organizationApi.invite', 'organizationApi.revokeInvitation', 'organizationApi.acceptInvitation'],
  blocker: 'Documented local DELIVERY_UNAVAILABLE. Production provider dispatch unverified.', next: 'Verify delivery, expiration, revocation and recipient binding using a mail sink.', priority: 'P1',
  tests: 'Isolated organization invitation payloads, delivery failure, acceptance and revocation. No email dispatch.',
})
feature('file-upload', 'Private uploads, scan and authorized downloads', null, null, 'BACKEND_ONLY', {
  auth: 'Object-scoped backend policy', blocker: 'Later tracker reports eight nonproduction routes. Exact paths unavailable; ClamD and clean-release acceptance pending.',
  next: 'Obtain current OpenAPI contract and verify quarantine and signed-download workflow before integrating.', priority: 'P1',
})
feature('payment-provider', 'Payment provider and webhook delivery', null, null, 'BLOCKED_BY_EXTERNAL_SERVICE', {
  auth: 'Verified server-to-server signatures', blocker: 'Conditional nonproduction webhook only documented. Settlement, ledger mapping, provider and finance configuration unverified.',
  next: 'Verify provider sandbox, reconciled events and authorized finance contract.', priority: 'P2',
})

if (new Set(features.map(row => row.featureId)).size !== features.length) throw new Error('Duplicate feature ID.')
const totals = features.reduce((counts, row) => ({ ...counts, [row.status]: (counts[row.status] ?? 0) + 1 }), {})
mkdirSync('docs/audit', { recursive: true })
writeFileSync('docs/audit/api-readiness.json', JSON.stringify({
  baselineDate: '2026-12-11', currentBackendSourceVerified: false, currentLiveBackendVerified: false,
  phase2: {
    stagingPreflight: 'BLOCKED_NO_APPROVED_ORIGIN',
    backendComparison: 'BLOCKED_NO_CURRENT_MOUNTED_ROUTER_OR_OPENAPI',
    evidence: 'PRODUCTION_API_READINESS.md#phase-2-integration-update',
  },
  featureCount: features.length, totals, endpointInventory: '../api/API_INTEGRATION_MATRIX.json', features,
}, null, 2) + '\n')

const escape = value => String(value ?? '—').replaceAll('|', '\\|')
const inline = value => value == null ? '—' : '`' + value + '`'
const lines = features.map(row => [
  row.featureName, inline(row.frontendRoute), row.componentPath ? `[${row.componentPath.split('/').at(-1)}](../../${row.componentPath})` : '—',
  row.endpoints.map(endpoint => inline(endpoint.consumer)).join('<br>') || '—',
  row.endpoints.map(endpoint => `${endpoint.method} ${inline(endpoint.path)}`).join('<br>') || '—',
  row.backendStatus, row.auth, row.database, row.status, row.tests, row.blockers.join(' ') || '—', row.nextActions.join(' ') || '—', row.priority,
].map(escape).join(' | '))
const counts = Object.entries(totals).sort().map(([status, total]) => `| ${status} | ${total} |`).join('\n')
writeFileSync('docs/audit/PROJECT_READINESS_MATRIX.md', `# Project readiness matrix\n\nGenerated by \`npm run audit:readiness\` from the frontend role/route catalogue, capability source, endpoint inventory, and audited interactions. Counts are feature records, including each configured staff module route, shared pages per role, guarded routes, and required capabilities with no page. Current backend source and live runtime were unavailable. A documented mount is historical, and production completeness is unverified throughout. VERIFIED_COMPLETE applies only to locally verified frontend behavior. NOT_APPLICABLE means a role's route is deliberately guarded. Data marked Backend requires server persistence where applicable. See the [production report](PRODUCTION_API_READINESS.md) for interaction and contract details, the [endpoint inventory](../api/API_INTEGRATION_MATRIX.md) for verification per operation, and the [backlog](REMAINING_WORK_BACKLOG.md) for missing workflow specifications.\n\n[Phase 2 evidence](PRODUCTION_API_READINESS.md#phase-2-integration-update) adds isolated authentication, session and organization membership invitation coverage. The staging preflight is blocked until an approved origin is supplied. Feature status counts are unchanged.\n\n**Records** · ${features.length}\n\n| Status | Count |\n|---|---:|\n${counts}\n\n| Module | Frontend route | Component | Service | Endpoint | Backend status | Auth requirement | Database | Functional status | Testing status | Blocker | Next action | Priority |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n${lines.map(line => '| ' + line + ' |').join('\n')}\n`)
