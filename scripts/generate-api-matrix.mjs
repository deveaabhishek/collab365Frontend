import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const contract = readFileSync('docs/backend-contracts/frontend-api-endpoints.md', 'utf8')
const deployedContract = 'docs/backend-contracts/public-api-endpoints.md'
const normalizePath = path => path.replace(/:[\w]+/g, ':id')
const deployedRoutes = new Map()
for (const line of readFileSync(deployedContract, 'utf8').split(/\r?\n/)) {
  const [, method, endpointCell, purpose, availability] = line.split('|').map(cell => cell.trim())
  if (!/^(GET|POST|PATCH|PUT|DELETE)$/.test(method ?? '')) continue
  for (const endpoint of endpointCell.replaceAll('`', '').split(', ')) {
    deployedRoutes.set(`${method} ${normalizePath(endpoint)}`, { method, endpoint, purpose, availability })
  }
}
const functions = {
  1: ['healthApi.health', 'healthApi.live', 'healthApi.ready'],
  2: ['catalogApi.categories', 'catalogApi.category', 'catalogApi.roles'],
  3: ['authApi.register', 'authApi.login', 'refreshOnce', 'authApi.reauthenticate', 'authApi.switchRole', 'authApi.logout', 'authApi.me', 'authApi.enrollmentStart', 'authApi.enrollmentConfirm', 'authApi.challengeVerify', 'authApi.recoveryRequest', 'authApi.recoveryApprove', 'authApi.mfaStatus', 'authApi.factorReplace'],
  4: ['sessionsApi.list', 'sessionsApi.current', 'sessionsApi.detail', 'sessionsApi.revoke', 'sessionsApi.revokeOthers', 'sessionsApi.revokeAll', 'rolesApi.mine', 'rolesApi.active'],
  5: ['individualApi.create', 'individualApi.get', 'individualApi.update', 'individualApi.dashboard'],
  6: ['influencerApi.create', 'influencerApi.get', 'influencerApi.update', 'influencerApi.categories', 'influencerApi.setCategories', 'influencerApi.languages', 'influencerApi.setLanguages', 'influencerApi.pricing', 'influencerApi.setPricing', 'influencerApi.availability', 'influencerApi.setAvailability', 'influencerApi.dashboard', 'influencerApi.portfolio', 'influencerApi.addPortfolio', 'influencerApi.editPortfolio', 'influencerApi.deletePortfolio', 'influencerApi.publicProfile', 'influencerApi.publicPortfolio'],
  7: ['organizationApi.create', 'organizationApi.list', 'organizationApi.get', 'organizationApi.update', 'organizationApi.members', 'organizationApi.acceptInvitation', 'organizationApi.invite', 'organizationApi.revokeInvitation', 'organizationApi.transfer', 'organizationApi.acceptTransfer'],
  8: ['notificationsApi.list', 'notificationsApi.unreadCount', 'notificationsApi.get', 'notificationsApi.read', 'notificationsApi.readAll', 'notificationsApi.preferences', 'notificationsApi.setPreference'],
  9: ['onboardingApi.get', 'onboardingApi.progress', 'onboardingApi.role', 'onboardingApi.completeStep', 'privacyApi.preferences', 'privacyApi.consents'],
}
const appSources = ['pages', 'layouts', 'features'].flatMap(dir =>
  readdirSync(join('src', dir), { recursive: true })
    .map(file => `src/${dir}/${file.replaceAll('\\', '/')}`)
    .filter(file => /\.tsx?$/.test(file))
    .map(file => [file, readFileSync(file, 'utf8')]),
)
const authContract = 'tests/integration/auth.test.tsx'
const controlled = {
  'healthApi.ready': 'tests/e2e/super-admin.spec.ts and staff dashboard fixtures',
  'healthApi.health': 'tests/e2e/super-admin.spec.ts (system health page)',
  'healthApi.live': 'tests/e2e/super-admin.spec.ts (system health page)',
  'authApi.login': 'tests/e2e/api-origin.spec.ts and tests/integration/auth.test.tsx',
  'authApi.me': 'tests/e2e/api-origin.spec.ts and tests/integration/auth.test.tsx',
  'authApi.register': authContract,
  'authApi.switchRole': authContract,
  'authApi.logout': authContract,
  'authApi.enrollmentStart': authContract,
  'authApi.enrollmentConfirm': `${authContract}; tests/e2e/recovery-codes.spec.ts`,
  'authApi.challengeVerify': authContract,
  'sessionsApi.list': authContract,
  'sessionsApi.current': authContract,
  'sessionsApi.detail': authContract,
  'sessionsApi.revoke': authContract,
  'organizationApi.invite': authContract,
  'organizationApi.acceptInvitation': authContract,
  'organizationApi.revokeInvitation': authContract,
  refreshOnce: authContract,
  'individualApi.dashboard': 'tests/e2e/api-origin.spec.ts',
  'individualApi.get': 'tests/e2e/api-origin.spec.ts',
  'individualApi.update': 'tests/e2e/api-origin.spec.ts',
  'notificationsApi.list': 'tests/e2e/api-origin.spec.ts',
  'notificationsApi.preferences': 'tests/e2e/api-origin.spec.ts',
  'notificationsApi.readAll': 'tests/e2e/super-admin.spec.ts',
  'notificationsApi.unreadCount': 'tests/e2e/api-origin.spec.ts and tests/e2e/super-admin.spec.ts',
  'onboardingApi.progress': 'tests/e2e/api-origin.spec.ts',
  'catalogApi.categories': 'tests/e2e/public.spec.ts and tests/e2e/super-admin.spec.ts',
  'catalogApi.roles': 'tests/e2e/public.spec.ts and tests/integration/auth.test.tsx',
}
const customerContract = 'tests/e2e/customer-services.spec.ts'
for (const consumer of [...functions[6], ...functions[7]]) {
  controlled[consumer] ??= authContract
}
const ec2Smoke = new Set([
  'healthApi.health', 'healthApi.live', 'healthApi.ready', 'catalogApi.categories', 'catalogApi.roles',
  'authApi.register', 'authApi.login', 'authApi.me', 'refreshOnce', 'authApi.logout', 'rolesApi.mine', 'rolesApi.active',
  'individualApi.create', 'individualApi.get', 'individualApi.dashboard',
  'notificationsApi.list', 'notificationsApi.unreadCount', 'onboardingApi.get', 'privacyApi.preferences', 'privacyApi.consents',
  'supportApi.create', 'supportApi.list', 'supportApi.detail', 'supportApi.reply', 'verificationApi.list',
])
const live = new Set(['healthApi.health', 'healthApi.live', 'healthApi.ready', 'catalogApi.categories', 'catalogApi.roles'])
const liveAuth = new Set(['authApi.login', 'authApi.logout', 'authApi.me', 'sessionsApi.current', 'rolesApi.mine', 'rolesApi.active', 'notificationsApi.list', 'onboardingApi.get', 'privacyApi.preferences', 'privacyApi.consents', 'organizationApi.list', 'individualApi.create', 'individualApi.get', 'individualApi.update', 'individualApi.dashboard', 'influencerApi.create', 'influencerApi.get', 'influencerApi.update', 'influencerApi.categories', 'influencerApi.setCategories', 'influencerApi.languages', 'influencerApi.setLanguages', 'influencerApi.pricing', 'influencerApi.setPricing', 'influencerApi.availability', 'influencerApi.setAvailability', 'influencerApi.dashboard', 'influencerApi.portfolio', 'influencerApi.addPortfolio'])
const rows = []
const specialPermissions = {
  'authApi.recoveryApprove': 'Eligible Super Admin with recent MFA authentication',
  'authApi.factorReplace': 'MFA-verified staff and password plus authenticator or recovery code',
  'organizationApi.create': 'Authorized organization creator with supported organization type',
  'organizationApi.list': 'Current account visibility and organization scope',
  'organizationApi.acceptInvitation': 'Authenticated invitation recipient with valid token',
  'organizationApi.invite': 'Authorized member of selected organization; EDITOR or VIEWER invitation',
  'organizationApi.transfer': 'Authorized organization scope with recent authentication',
  'organizationApi.acceptTransfer': 'Eligible authenticated recipient with issued transfer ID',
  'onboardingApi.completeStep': 'Assigned public role and verified persisted step requirements',
}
const counts = {}
let section = 0
for (const line of contract.split(/\r?\n/)) {
  const heading = /^## ([1-9])\./.exec(line)
  if (heading) section = Number(heading[1])
  const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean)
  if (!/^(GET|POST|PATCH|PUT|DELETE)$/.test(cells[0] ?? '')) continue
  const index = counts[section] ?? 0
  const clientFunction = functions[section]?.[index]
  if (!clientFunction) throw new Error(`Unmapped endpoint in section ${section}: ${line}`)
  counts[section] = index + 1
  const role = section === 5 ? 'INDIVIDUAL' : section === 6 ? (cells[1].includes('/:id') ? 'Public' : 'INFLUENCER') : section === 7 ? 'Authorized organization member' : section === 8 || section === 9 || section === 4 ? 'Authenticated' : section === 3 ? (cells[1].includes('/mfa/') ? 'Staff challenge or authorized staff' : cells[1].includes('/me') || cells[1].includes('logout') || cells[1].includes('switch-role') || cells[1].includes('reauthenticate') ? 'Authenticated' : 'Public or refresh credential') : 'Public'
  const [service, member] = clientFunction.split('.')
  const consumers = clientFunction === 'refreshOnce' ? ['src/api/client.ts (401 recovery)']
    : appSources.filter(([, source]) => new RegExp(`\\b${clientFunction.replace('.', '\\.')}\\b`).test(source) ||
      (service === 'healthApi' && source.includes('healthApi[check]') && source.includes(`check: '${member}'`))).map(([file]) => file)
  const backendBlocker = clientFunction === 'organizationApi.invite' ? 'Delivery unavailable in documented local environment'
    : cells[1].includes('/mfa/') ? 'Local encryption setup reported later. Current staff/provider acceptance unverified.' : ''
  rows.push({
    method: cells[0], endpoint: cells[1].replaceAll('`', ''), role, clientFunction,
    uiConnected: consumers.length > 0, consumers, backendMounted: null, mountedBaseline: true,
    backendHandler: null, backendService: null, databaseDependencies: null,
    authentication: section === 3 ? cells[2] : section <= 2 || role === 'Public' ? 'Public' : 'Bearer',
    permissions: specialPermissions[clientFunction] ?? role,
    queryAndPath: cells[section === 3 ? 3 : 2], requestBody: cells[section === 3 ? 4 : 3] ?? 'None',
    response: section === 1 ? 'Raw response body; status from documented health contract.'
      : cells[0] === 'DELETE' || ['authApi.logout', 'notificationsApi.read', 'notificationsApi.readAll'].includes(clientFunction)
        ? 'Client ignores the response body. See baseline for documented status.'
        : 'Client expects { data }; see baseline for documented payload details. Exact backend schema unverified.',
    validationEvidence: 'Baseline path/body and group notes. Current server validators unavailable.',
    errorCodes: clientFunction === 'organizationApi.invite' ? ['DELIVERY_UNAVAILABLE'] : null,
    backendBlocker,
    testStatus: live.has(clientFunction) ? 'HISTORICAL_PUBLIC_200'
      : liveAuth.has(clientFunction) ? 'HISTORICAL_AUTH_2XX'
      : clientFunction === 'influencerApi.publicProfile' ? 'HISTORICAL_PRIVATE_DENIAL_404' : 'NO_HISTORICAL_HTTP_EVIDENCE',
    controlledTest: controlled[clientFunction] ?? null, endToEndVerified: false,
  })
}
if (rows.length !== 73) throw new Error(`Expected 73 operations, found ${rows.length}`)
const operationKeys = new Set(rows.map(row => `${row.method} ${normalizePath(row.endpoint)}`))
const additional = {
  'POST /api/v1/support/tickets': 'supportApi.create',
  'GET /api/v1/support/tickets': 'supportApi.list',
  'GET /api/v1/support/tickets/:id': 'supportApi.detail',
  'POST /api/v1/support/tickets/:id/messages': 'supportApi.reply',
  'GET /api/v1/support/tickets/:id/messages': 'supportApi.messages',
  'GET /api/v1/verification': 'verificationApi.list',
  'GET /api/v1/verification/:id': 'verificationApi.detail',
  'POST /api/v1/verification': null,
  'POST /api/v1/verification/:id/resubmit': null,
}
for (const [key, route] of deployedRoutes) {
  if (operationKeys.has(key)) continue
  if (!Object.hasOwn(additional, key)) throw new Error(`Classify newly documented production operation ${key}`)
  const clientFunction = additional[key]
  const consumers = clientFunction ? appSources.filter(([, source]) => source.includes(clientFunction)).map(([file]) => file) : []
  rows.push({
    method: route.method, endpoint: route.endpoint, role: 'Authenticated', clientFunction, consumers,
    uiConnected: consumers.length > 0, mountedBaseline: false, authentication: 'Bearer',
    permissions: 'Authenticated owner scope', queryAndPath: route.method === 'GET' ? route.purpose : 'See deployed contract',
    requestBody: route.method === 'POST' ? route.purpose : 'None',
    response: 'JSON data envelope. See deployed contract.',
    backendBlocker: clientFunction ? '' : 'Clean private files required. Production uploads and scanning are unavailable.',
    testStatus: 'OUTSIDE_DECEMBER_11_BASELINE',
    controlledTest: clientFunction ? customerContract : null, endToEndVerified: false,
  })
}
for (const row of rows) {
  const deployed = deployedRoutes.get(`${row.method} ${normalizePath(row.endpoint)}`)
  row.sourceDocument = deployed ? deployedContract : 'docs/backend-contracts/frontend-api-endpoints.md'
  row.backendMounted = Boolean(deployed)
  row.ec2SmokeStatus = ec2Smoke.has(row.clientFunction) ? 'REPORTED_PASS' : row.endpoint.startsWith('/api/v1/sessions') && row.method === 'GET' ? 'AREA_READS_REPORTED' : 'NOT_INDIVIDUALLY_REPORTED'
  row.currentLiveVerification = live.has(row.clientFunction) ? 'LIVE_VERIFIED' : 'PENDING'
  if (row.clientFunction === 'organizationApi.invite') row.backendBlocker = 'EC2 SES delivery unavailable (503 DELIVERY_UNAVAILABLE).'
  if (row.endpoint.includes('/mfa/')) row.backendBlocker = 'EC2 staff accounts require separate provisioning. Live acceptance pending.'
  if (row.clientFunction === 'authApi.enrollmentConfirm') {
    row.response = 'Reads the token pair and optional data.recoveryCodes. The deployed handoff does not specify the response schema. Tests use synthetic responses.'
    row.backendBlocker = 'Verify the exact recovery-code response with separately provisioned staff in nonproduction.'
  }
  row.status = !deployed ? 'NOT_MOUNTED'
    : !row.clientFunction || row.clientFunction === 'organizationApi.invite' ? 'MOUNTED_BLOCKED'
      : live.has(row.clientFunction) ? 'LIVE_VERIFIED'
        : row.uiConnected ? 'FRONTEND_CONNECTED_UNVERIFIED' : 'MOUNTED_NOT_E2E_VERIFIED'
}
rows.push({
  method: 'GET', endpoint: '/api/v1/admin/users', role: 'Active Admin or Super Admin',
  clientFunction: 'userDirectoryService.getUsers', consumers: ['src/pages/staff/UserDirectoryPage.tsx', 'src/features/user-directory/directory-queries.ts'], uiConnected: true, mountedBaseline: false, backendMounted: true,
  authentication: 'Bearer session after required staff MFA', permissions: 'Read access for active ADMIN and SUPER_ADMIN, scoped by backend authorization.',
  queryAndPath: 'Optional page, size, assigned role, accountType (PUBLIC or STAFF), and status.', requestBody: 'None',
  response: 'Owner-supplied sample with data.items, page, size, total and hasMore. Each account includes id, email, displayName, accountType, status, emailVerified, createdAt and roles.',
  sourceDocument: 'docs/backend-contracts/frontend-api-endpoints.md', status: 'FRONTEND_CONNECTED_UNVERIFIED',
  ec2SmokeStatus: 'NO_AUTHENTICATED_GET', currentLiveVerification: 'HTTPS_CORS_AND_UNAUTHENTICATED_DENIAL',
  backendBlocker: 'Owner confirmed the route and sample. Live role grants, combined filters and page limits require approved staff sessions. Private profile details require a separate API.',
  controlledTest: 'Directory service, MFA, permission, pagination, cache and category fixtures. See the EC2 verification report for live evidence.', endToEndVerified: false,
})
mkdirSync('docs/api', { recursive: true })
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.json'), JSON.stringify(rows, null, 2) + '\n')
const header = '| Method and endpoint | Auth / scope | Request path and query | Request body | Frontend client and consumers | Production status | Reported EC2 smoke | Fixture coverage | Blocker |\n|---|---|---|---|---|---|---|---|---|'
const inlineCode = text => '`' + text + '`'
const lines = rows.map(row => `| ${row.method} ${inlineCode(row.endpoint)} | ${row.authentication} / ${row.permissions} | ${row.queryAndPath} | ${row.requestBody} | ${row.clientFunction ? inlineCode(row.clientFunction) : '—'} · ${row.consumers.map(inlineCode).join('<br>') || 'No application consumer'} | ${row.status} | ${row.ec2SmokeStatus} | ${row.controlledTest || '—'} | ${row.backendBlocker || '—'} |`)
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.md'), `# API endpoint inventory\n\nGenerated with \`npm run matrix\` from the [December 17 deployed route reference](../backend-contracts/public-api-endpoints.md), the [December 11 historical baseline](../backend-contracts/frontend-api-endpoints.md), and current frontend consumers. The [JSON inventory](API_INTEGRATION_MATRIX.json) retains historical evidence and records current public checks separately from the backend-reported EC2 smoke. See the [deployed verification report](../audit/EC2_API_VERIFICATION.md) for acceptance limits.\n\n${header}\n${lines.join('\n')}\n`)
