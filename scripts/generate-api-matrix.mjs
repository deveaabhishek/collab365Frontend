import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const contract = readFileSync('docs/backend-contracts/frontend-api-endpoints.md', 'utf8')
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
    .filter(file => /\.tsx?$/.test(file) && !file.startsWith('src/features/preview/'))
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
  'authApi.enrollmentConfirm': authContract,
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
mkdirSync('docs/api', { recursive: true })
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.json'), JSON.stringify(rows, null, 2) + '\n')
const header = '| Method and endpoint | Auth / scope | Request path and query | Request body | Frontend client and consumers | Verification | Environment blocker |\n|---|---|---|---|---|---|---|'
const inlineCode = text => '`' + text + '`'
const lines = rows.map(row => `| ${row.method} ${inlineCode(row.endpoint)} | ${row.authentication} / ${row.permissions} | ${row.queryAndPath} | ${row.requestBody} | ${inlineCode(row.clientFunction)} · ${row.consumers.map(inlineCode).join('<br>') || 'No application consumer'} | ${row.testStatus}${row.controlledTest ? ` · Controlled: ${row.controlledTest}` : ''} | ${row.backendBlocker || '—'} |`)
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.md'), `# API endpoint inventory\n\nGenerated with \`npm run matrix\` from the [73-operation baseline](../backend-contracts/frontend-api-endpoints.md) and current frontend source. All rows were documented as mounted on 11 December 2026. Current mount, controllers, backend services, per-route database dependencies, exact response validators, and server error enums could not be verified. The [JSON inventory](API_INTEGRATION_MATRIX.json) represents these unknowns explicitly. Historical HTTP results and controlled browser/MSW coverage are separate from live acceptance.\n\nThe [later tracker](../backend-contracts/final-backend-completion-tracker.md) reports eight nonproduction upload routes without giving their exact paths. They have no frontend upload transport. The baseline also documents a conditional nonproduction server-to-server Razorpay webhook. Neither group is included in the 73 historical frontend operations.\n\n${header}\n${lines.join('\n')}\n`)
