import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import './generate-api-matrix.mjs'

const read = file => readFileSync(file, 'utf8')
const endpoints = JSON.parse(read('docs/api/API_INTEGRATION_MATRIX.json'))
const api = new Map(endpoints.map(endpoint => [endpoint.clientFunction ?? `${endpoint.method} ${endpoint.endpoint}`, endpoint]))
const rolePaths = Object.fromEntries([...read('src/constants/roles.ts').matchAll(/^ {2}([A-Z_]+): '(\/[^']+)',/gm)]
  .map(([, role, path]) => [role, path]))
const features = []
const staffRoles = new Set(['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'])
const ui = {
  public: 'src/pages/public/',
  auth: 'src/pages/auth/',
  dashboard: 'src/pages/dashboard/',
  staff: 'src/pages/staff/',
}

function feature(featureId, featureName, frontendRoute, componentPath, status, options = {}) {
  const { methods = [], auth = 'Public', blocker = '', next = '', priority = 'P1', tests = 'Not individually exercised in this audit', authorizedElsewhere = false, directory } = options
  const operations = methods.map(id => {
    const operation = api.get(id)
    if (!operation) throw new Error(`Unknown API mapping: ${id}`)
    return {
      method: operation.method, path: operation.endpoint, consumer: operation.clientFunction, documentedMounted: operation.backendMounted,
      sourceDocument: operation.sourceDocument, productionStatus: operation.status,
      ec2SmokeStatus: operation.ec2SmokeStatus, currentLiveVerification: operation.currentLiveVerification,
      authentication: operation.authentication, permissions: operation.permissions,
      fixture: operation.controlledTest, blocker: operation.backendBlocker,
    }
  })
  const frontendConnected = methods.some(id => api.get(id)?.uiConnected) && !authorizedElsewhere && status !== 'BACKEND_ONLY'
  const backendMounted = operations.length && operations.every(operation => operation.documentedMounted !== null)
    ? operations.every(operation => operation.documentedMounted) : null
  const productionStatus = operations.length ? operations.every(operation => operation.productionStatus === 'LIVE_VERIFIED') ? 'LIVE_VERIFIED'
    : operations.every(operation => operation.productionStatus === 'MOUNTED_BLOCKED') ? 'MOUNTED_BLOCKED'
      : backendMounted === null ? 'CONTRACT_UNVERIFIED' : !backendMounted ? 'NOT_MOUNTED'
        : frontendConnected ? 'FRONTEND_CONNECTED_UNVERIFIED' : 'MOUNTED_NOT_E2E_VERIFIED'
    : status === 'BLOCKED_BY_CONFIGURATION' ? 'CONFIGURATION_BLOCKED'
      : status === 'BLOCKED_BY_EXTERNAL_SERVICE' ? 'EXTERNAL_DEPENDENCY_BLOCKED'
        : status === 'VERIFIED_COMPLETE' || status === 'MOCK_ONLY' ? 'FIXTURE_VERIFIED_ONLY'
          : ['FRONTEND_ONLY', 'MISSING'].includes(status) && blocker ? 'NOT_MOUNTED' : status
  features.push({
    featureId, featureName, frontendRoute, componentPath,
    servicePath: directory ? 'src/features/user-directory/user-directory-service.ts' : frontendConnected ? 'src/api/endpoints.ts' : null,
    ...(directory ? { directory } : {}),
    endpointMethod: operations.length === 1 ? operations[0].method : null,
    endpointPath: operations.length === 1 ? operations[0].path : null,
    endpoints: operations, backendMounted, frontendConnected,
    sourceDocument: operations[0]?.sourceDocument ?? (productionStatus === 'NOT_MOUNTED' ? 'docs/backend-contracts/public-api-endpoints.md' : null),
    backendStatus: backendMounted === true ? 'DOCUMENTED_DEPLOYED' : backendMounted === false || productionStatus === 'NOT_MOUNTED' ? 'NO_MATCHING_DEPLOYED_OPERATION' : productionStatus === 'CONTRACT_UNVERIFIED' ? 'MOUNT_UNVERIFIED' : 'NOT_APPLICABLE',
    status: productionStatus, previousStatus: status, auth, activeRoleRequirement: auth,
    ec2SmokeStatus: [...new Set(operations.map(operation => operation.ec2SmokeStatus))],
    currentLiveVerification: [...new Set(operations.map(operation => operation.currentLiveVerification))],
    database: frontendConnected ? 'Backend scoped operations' : 'No API data',
    authVerified: false, contractTested: status !== 'BACKEND_ONLY' && operations.some(operation => operation.fixture && operation.productionStatus !== 'CONTRACT_UNVERIFIED'),
    endToEndVerified: false, environmentReady: false, productionReady: false,
    tests, blockers: [...new Set([blocker, ...operations.map(operation => operation.blocker)].filter(Boolean))],
    backendDependencies: ['NOT_MOUNTED', 'CONTRACT_UNVERIFIED'].includes(productionStatus) || operations.some(operation => operation.productionStatus === 'MOUNTED_BLOCKED') ? blocker : '',
    nextActions: next ? [next] : [], priority,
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
  { methods: ['catalogApi.categories'], blocker: 'The current EC2 category seed is empty.', next: 'Verify populated catalogue and category detail after approved seeding.', tests: 'Chrome loaded the live empty catalogue from EC2 and displayed the empty state.' })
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
    auth: 'Staff challenge or authorized staff', blocker: 'The deployed handoff does not specify the enrollment recovery-code response. Staff identities and a nonproduction API are needed for acceptance.', next: 'Confirm the response schema and verify enrollment, single-use recovery, recent assurance and factor replacement on an isolated backend.', priority: 'P0', tests: 'Synthetic enrollment and acknowledgment for all four staff roles, invalid-code retry, challenge routing, browser download and missing-code guidance.' })
for (const [role, base] of Object.entries(rolePaths)) {
  if (staffRoles.has(role)) continue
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
      ...endpoints.filter(endpoint => endpoint.clientFunction?.startsWith('influencerApi.') && /categories|languages|pricing|availability|portfolio/i.test(endpoint.clientFunction) && !endpoint.clientFunction.includes('public')).map(endpoint => endpoint.clientFunction)] : []
  feature(`${slug}-profile`, `${role} profile route`, base + '/profile', ui.dashboard + 'ProfilePage.tsx',
    profileMethods.length ? 'PARTIALLY_INTEGRATED' : 'NOT_APPLICABLE', {
      auth: role, methods: profileMethods, blocker: profileMethods.length ? 'Current live writes and response shapes unverified; creator portfolio uses HTTPS links.' : 'Route guard denies this role.',
      next: profileMethods.length ? verify : 'Separate role-specific profile contract needed before adding access.',
      tests: role === 'INDIVIDUAL' ? http.tests : 'Historical self-profile operations for Influencer; other roles deliberately excluded',
    })
  const organizationAccess = ['BRAND', 'BRAND_MANAGER', 'COMPANY'].includes(role)
  feature(`${slug}-organizations`, `${role} organizations route`, base + '/organizations', ui.dashboard + 'OrganizationsPage.tsx',
    organizationAccess ? 'PARTIALLY_INTEGRATED' : 'NOT_APPLICABLE', {
      auth: role, methods: organizationAccess ? endpoints.filter(endpoint => endpoint.clientFunction?.startsWith('organizationApi.') && (role !== 'BRAND_MANAGER' || endpoint.clientFunction !== 'organizationApi.create')).map(endpoint => endpoint.clientFunction) : [],
      blocker: organizationAccess ? 'SES delivery unavailable on EC2. Server scope and transfer acceptance pending.' : 'Route guard denies this role.',
      next: organizationAccess ? 'Verify organization-specific object permissions and transfer lifecycle using test accounts.' : '',
    })
  feature(`${slug}-onboarding`, `${role} onboarding checklist`, base + '/onboarding', ui.dashboard + 'OnboardingPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: ['onboardingApi.get', 'onboardingApi.role', 'onboardingApi.completeStep'],
    blocker: 'Backend evidence controls completion. Email/phone verification flows and manager profile setup are absent.',
    next: 'Verify role step policies and add missing fulfillment workflows.',
  })
  feature(`${slug}-support`, `${role} customer support`, `${base}/support; ${base}/support/:ticketId`, ui.dashboard + 'SupportPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: ['supportApi.list', 'supportApi.create', 'supportApi.detail', 'supportApi.messages', 'supportApi.reply'],
    tests: 'Browser fixture covers create, list, detail, message history, reply and conflict. EC2 account acceptance pending.',
    next: 'Verify owner and cross-account access with authorized test identities.',
  })
  feature(`${slug}-verification`, `${role} verification history`, `${base}/verification; ${base}/verification/:verificationId`, ui.dashboard + 'VerificationPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: ['verificationApi.list', 'verificationApi.detail'],
    tests: 'Browser fixture covers pagination, detail and the submission unavailable state.',
    next: 'Verify real history and owner boundaries on an approved account.',
  })
}

const notificationMethods = endpoints.filter(endpoint => endpoint.clientFunction?.startsWith('notificationsApi.')).map(endpoint => endpoint.clientFunction)
const settingsMethods = endpoints.filter(endpoint => /^(sessionsApi|rolesApi|privacyApi)\./.test(endpoint.clientFunction)).map(endpoint => endpoint.clientFunction)
for (const [role, base] of Object.entries(rolePaths)) {
  const id = role.toLowerCase().replaceAll('_', '-')
  feature(`${id}-account-notifications`, `${role} notifications`, base + '/notifications', ui.dashboard + 'NotificationsPage.tsx', 'PARTIALLY_INTEGRATED',
    { auth: role, methods: notificationMethods, tests: 'Controlled pagination, 403, and read-all count refresh; live writes unverified', next: verify })
  feature(`${id}-account-settings`, `${role} account settings`, base + '/settings', ui.dashboard + 'SettingsPage.tsx', 'PARTIALLY_INTEGRATED', {
    auth: role, methods: staffRoles.has(role) ? [...settingsMethods, 'authApi.mfaStatus', 'authApi.factorReplace', 'authApi.reauthenticate', ...(role === 'SUPER_ADMIN' ? ['authApi.recoveryApprove'] : [])] : settingsMethods,
    blocker: 'Conditional session revocation and staff MFA unverified. Privacy is read-only.', next: verify, tests: accountTests, priority: 'P0',
  })
}

const staff = {
  SUPER_ADMIN: ['super-admin', 'AdminModulePage', [['roles', 'RolesPage'], ['invitations', 'InvitationsPage'], ['categories', 'AdminCategoriesPage'], ['health', 'SystemHealthPage']]],
  ADMIN: ['admin', 'AdminModulePage', [['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage'], ['categories', 'AdminCategoriesPage'], ['health', 'SystemHealthPage']]],
  TEAM_MANAGER: ['team-manager', 'ModulePage', [['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage']]],
  TEAM_MEMBER: ['team-member', 'ModulePage', [['today', 'TodayPage'], ['activity', 'MyActivityPage'], ['permissions', 'MyPermissionsPage']]],
}
const directoryRoles = new Map([...read('src/features/user-directory/directory-categories.ts')
  .matchAll(/^ {2}'?([a-z-]+)'?: \{ title: '[^']+'(?:, role: '([A-Z_]+)')? \},$/gm)]
  .map(([, slug, role]) => [slug, role ?? null]))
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
    if (directoryRoles.has(slug) && (role === 'SUPER_ADMIN' || role === 'ADMIN')) {
      const roleFilter = directoryRoles.get(slug)
      const prefetch = !roleFilter ? 'First page after MFA and verified role'
        : role === 'ADMIN' && ['ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(roleFilter) ? 'On demand'
          : 'First page after All Users succeeds and browser yields'
      feature(`${folder}-module-${slug}`, `${role} · ${title}`, `${base}/modules/${slug}`, ui.staff + 'UserDirectoryPage.tsx', 'IMPLEMENTED_UNVERIFIED', {
        auth: role, methods: ['userDirectoryService.getUsers'], priority: 'P0',
        directory: {
          roleFilter, accountTypeFilter: null, queryKey: '[endpoint, session generation, account ID, active role, filters]',
          prefetch, liveVerification: 'Pending approved staff session', profileDetails: 'Separate authorized API required',
        },
        tests: `Role ${roleFilter ?? 'optional'}, account type optional. ${prefetch}. Session-scoped query cache. Directory contract and permission fixtures.`,
        next: 'Verify combined filters, pagination, result scope and permissions with both approved staff roles.',
      })
      continue
    }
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
  auth: 'Authorized organization member', methods: ['organizationApi.invite'],
  blocker: 'EC2 returns DELIVERY_UNAVAILABLE until SES is configured.', next: 'Verify delivery, expiration, revocation and recipient binding using a mail sink.', priority: 'P1',
  tests: 'Isolated organization invitation payloads, delivery failure, acceptance and revocation. No email dispatch.',
})
feature('file-upload', 'Private uploads, scan and authorized downloads', null, null, 'FRONTEND_ONLY', {
  auth: 'Object-scoped backend policy', blocker: 'The eight routes reported in the December 11 tracker are nonproduction. EC2 excludes uploads and scanning.',
  next: 'Obtain current OpenAPI contract and verify quarantine and signed-download workflow before integrating.', priority: 'P1',
})
feature('verification-submission', 'Verification submission and resubmission', '/dashboard/{role}/verification', ui.dashboard + 'VerificationPage.tsx', 'BLOCKED_BY_CONFIGURATION', {
  methods: ['POST /api/v1/verification', 'POST /api/v1/verification/:id/resubmit'],
  auth: 'Authenticated owner; eligible request or organization scope', blocker: 'Requires authorized clean private files.',
  next: 'Verify the production upload, quarantine and scan workflow before enabling forms.', priority: 'P2',
})
feature('hosted-deployment', 'Hosted frontend and cross-origin deployment', null, null, 'BLOCKED_BY_CONFIGURATION', {
  blocker: 'Approved frontend origin and a deployment target are required.', next: 'Allow the exact hosted origin on EC2, publish dist and verify browser preflights.', priority: 'P0',
})
feature('payment-provider', 'Payment provider and webhook delivery', null, null, 'BLOCKED_BY_EXTERNAL_SERVICE', {
  auth: 'Verified server-to-server signatures', blocker: 'Conditional nonproduction webhook only documented. Settlement, ledger mapping, provider and finance configuration unverified.',
  next: 'Verify provider sandbox, reconciled events and authorized finance contract.', priority: 'P2',
})

if (new Set(features.map(row => row.featureId)).size !== features.length) throw new Error('Duplicate feature ID.')
const totals = features.reduce((counts, row) => ({ ...counts, [row.status]: (counts[row.status] ?? 0) + 1 }), {})
const auditedRoutes = rows => new Set(rows.flatMap(row => (row.frontendRoute ?? '').split('; ')
  .filter(path => path.startsWith('/') && !path.includes('{')))).size
const routeCount = auditedRoutes(features)
const connectedRouteCount = auditedRoutes(features.filter(row => row.frontendConnected))
mkdirSync('docs/audit', { recursive: true })
writeFileSync('docs/audit/api-readiness.json', JSON.stringify({
  baselineDate: '2026-12-11', deployedContractDate: '2026-12-17',
  currentBackendSourceVerified: false, currentLiveBackendVerified: 'PUBLIC_READS_ONLY', productionReady: false,
  phase2: {
    stagingPreflight: 'BLOCKED_NO_APPROVED_ORIGIN',
    backendComparison: 'BLOCKED_NO_CURRENT_MOUNTED_ROUTER_OR_OPENAPI',
    evidence: 'PRODUCTION_API_READINESS.md#phase-2-integration-update',
  },
  featureCount: features.length, routeCount, connectedRouteCount, totals, endpointInventory: '../api/API_INTEGRATION_MATRIX.json', features,
}, null, 2) + '\n')

const escape = value => String(value ?? '—').replaceAll('|', '\\|')
const inline = value => value == null ? '—' : '`' + value + '`'
const lines = features.map(row => [
  inline(row.featureId), row.featureName, inline(row.frontendRoute), row.componentPath ? `[${row.componentPath.split('/').at(-1)}](../../${row.componentPath})` : '—',
  row.endpoints.map(endpoint => inline(endpoint.consumer)).join('<br>') || '—',
  row.endpoints.map(endpoint => `${endpoint.method} ${inline(endpoint.path)}`).join('<br>') || '—',
  row.backendStatus, row.auth, row.status, row.ec2SmokeStatus.join(', ') || '?', row.currentLiveVerification.join(', ') || '?', row.frontendConnected ? 'Yes' : '?', row.tests, row.blockers.join(' ') || '—', row.nextActions.join(' ') || '—', row.priority,
].map(escape).join(' | '))
const counts = Object.entries(totals).sort().map(([status, total]) => `| ${status} | ${total} |`).join('\n')
writeFileSync('docs/audit/PROJECT_READINESS_MATRIX.md', `# Project readiness matrix\n\nGenerated from the [December 17 deployed contract](../backend-contracts/public-api-endpoints.md), frontend routes and integration evidence. Recorded EC2 smoke results came from the backend handoff. This pass directly verified public reads and local CORS. See the [verification report](EC2_API_VERIFICATION.md), [operation inventory](../api/API_INTEGRATION_MATRIX.md), [machine-readable matrix](api-readiness.json), and [remaining work](REMAINING_WORK_BACKLOG.md).\n\nThe ${features.length} records cover ${routeCount} distinct public or role-specific application paths, including ${connectedRouteCount} with frontend API consumers. The path counts exclude redirect aliases, catch-alls and aggregate placeholders. A consumer link indicates a connection in code. See the evidence columns for live acceptance.\n\n| Status | Count |\n|---|---:|\n${counts}\n\n| ID | Feature | Frontend route | Component | Service | Endpoint | Production mount | Role or auth | Status | EC2 smoke | Current live evidence | Frontend connected | Testing evidence | Blocker | Next action | Priority |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n${lines.map(line => '| ' + line + ' |').join('\n')}\n`)
const previewFile = read('src/features/sample-workspace/availability.ts')
const previewRoutes = new Map([...previewFile.matchAll(/^ {2}'([^']+)': '([^']+)',/gm)].map(([, id, view]) => [id, view]))
const publicOverviewIds = new Set(Object.keys(rolePaths).filter(role => !staffRoles.has(role))
  .map(role => role.toLowerCase().replaceAll('_', '-') + '-overview'))
const dataModes = features.flatMap(feature => {
  const paths = (feature.frontendRoute ?? '').split('; ').filter(path => path.startsWith('/') && !path.includes('{'))
  const prefix = Object.keys(staff).map(role => staff[role][0]).find(folder => feature.featureId.startsWith(folder + '-'))
  const suffix = prefix ? feature.featureId.slice(prefix.length + 1).replace(/^module-/, '') : ''
  const sampleKey = prefix ? prefix + '.' + suffix : ''
  const sampleView = previewRoutes.get(sampleKey) ?? (publicOverviewIds.has(feature.featureId) ? 'overview' : undefined)
  const source = feature.frontendConnected
    ? feature.previousStatus === 'PARTIALLY_INTEGRATED' || ['CONTRACT_UNVERIFIED', 'MOUNTED_BLOCKED'].includes(feature.status)
      ? 'PARTIALLY_CONNECTED' : 'REAL_BACKEND'
    : ['FIXTURE_VERIFIED_ONLY', 'IMPLEMENTED_UNVERIFIED'].includes(feature.status) && !feature.endpoints.length
      ? 'Presentation only' : 'UNAVAILABLE'
  return paths.map(path => ({
    path, key: sampleKey, role: feature.auth, source, sampleView,
    feature: feature.featureName, blockers: feature.blockers.join(' '),
  }))
})
for (const key of previewRoutes.keys()) {
  if (!dataModes.some(row => row.key === key)) throw new Error('Sample workspace destination is absent from the readiness inventory: ' + key)
}
const routesWithPreview = dataModes.filter(row => row.sampleView)
const dataModeCounts = Object.entries(dataModes.reduce((counts, row) => ({
  ...counts, [row.source]: (counts[row.source] ?? 0) + 1,
}), {})).map(([mode, count]) => `${mode}: ${count}`).join(' · ')
const dataRows = dataModes.map(row => [
  inline(row.path), row.role, row.feature, row.source,
  row.sampleView ? 'SYNTHETIC_PREVIEW (' + row.sampleView + ')' : '—', row.blockers || '—',
].map(escape).join(' | ')).join(' |\n| ')
writeFileSync('docs/audit/FRONTEND_DATA_SOURCES.md', [
  '# Frontend data-source inventory',
  '',
  'Generated by npm run audit:readiness from the route and endpoint inventories and the explicit sample-destination allowlist.',
  '',
  `The audit covers ${routeCount} distinct application paths and ${dataModes.length} route/scope entries. Admin and Team Manager share the /admin prefix and are listed separately. The sample workspace is available on ${routesWithPreview.length} route/scope entries when explicitly enabled.`,
  '',
  `Standard mode by route/scope entry · ${dataModeCounts}.`,
  '',
  '| Data source | Meaning |',
  '|---|---|',
  '| REAL_BACKEND | Feature reads or writes through a documented API. Live acceptance varies by endpoint. |',
  '| PARTIALLY_CONNECTED | The page calls an API, with some operations or response mapping still incomplete. |',
  '| SYNTHETIC_PREVIEW | Explicitly labelled, deterministic operational examples. The preview layer issues no API requests. |',
  '| UNAVAILABLE | Required API or authorised workflow is missing. |',
  '',
  'Set VITE_ENABLE_SAMPLE_WORKSPACE=true for development or an approved staging build. Production builds ignore the flag. Supported operational destinations display the preview within their existing authenticated role routes. Dashboard previews are additive. The sample layer is independent of live request success or failure. Task status changes live in the current workspace memory and reset on refresh. The registered-user directory uses the shared HTTPS endpoint and displays validated backend rows for authorized staff. Independent live acceptance remains pending.',
  '',
  'Authentication, user and staff identities, permissions, invitations, verification, Support, notifications, security audit events and transaction records use their existing real or unavailable states. The illustrative finance report uses campaign budget, revenue and expense calculations, with no transaction, wallet, payment or payout records.',
  '',
  'See the [readiness matrix](PROJECT_READINESS_MATRIX.md) and [endpoint inventory](../api/API_INTEGRATION_MATRIX.md) for backend verification evidence.',
  '',
  '| Route | Scope | Feature | Standard mode | Opt-in preview | Backend dependency |',
  '|---|---|---|---|---|---|',
  '| ' + dataRows + ' |',
  '',
].join('\n'))
