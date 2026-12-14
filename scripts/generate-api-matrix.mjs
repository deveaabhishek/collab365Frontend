import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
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
const wired = new Set([
  'catalogApi.categories', 'catalogApi.category', 'catalogApi.roles', 'authApi.register', 'authApi.login', 'authApi.me', 'authApi.logout', 'authApi.switchRole', 'authApi.enrollmentStart', 'authApi.enrollmentConfirm', 'authApi.challengeVerify', 'authApi.recoveryApprove', 'authApi.factorReplace',
  'sessionsApi.list', 'sessionsApi.current', 'sessionsApi.detail', 'sessionsApi.revoke', 'sessionsApi.revokeOthers', 'sessionsApi.revokeAll', 'rolesApi.mine', 'rolesApi.active', 'authApi.reauthenticate', 'authApi.recoveryRequest',
  'individualApi.create', 'individualApi.get', 'individualApi.update', 'individualApi.dashboard',
  'influencerApi.create', 'influencerApi.get', 'influencerApi.update', 'influencerApi.categories', 'influencerApi.setCategories', 'influencerApi.languages', 'influencerApi.setLanguages', 'influencerApi.pricing', 'influencerApi.setPricing', 'influencerApi.availability', 'influencerApi.setAvailability', 'influencerApi.dashboard', 'influencerApi.portfolio', 'influencerApi.addPortfolio', 'influencerApi.editPortfolio', 'influencerApi.deletePortfolio', 'influencerApi.publicProfile', 'influencerApi.publicPortfolio',
  'organizationApi.create', 'organizationApi.list', 'organizationApi.get', 'organizationApi.update', 'organizationApi.members', 'organizationApi.acceptInvitation', 'organizationApi.invite', 'organizationApi.revokeInvitation', 'organizationApi.transfer', 'organizationApi.acceptTransfer',
  'notificationsApi.list', 'notificationsApi.unreadCount', 'notificationsApi.get', 'notificationsApi.read', 'notificationsApi.readAll', 'notificationsApi.preferences', 'notificationsApi.setPreference',
  'onboardingApi.get', 'onboardingApi.progress', 'onboardingApi.role', 'onboardingApi.completeStep', 'privacyApi.preferences', 'privacyApi.consents', 'authApi.mfaStatus',
])
const live = new Set(['healthApi.health', 'healthApi.live', 'healthApi.ready', 'catalogApi.categories', 'catalogApi.roles'])
const liveAuth = new Set(['authApi.login', 'authApi.logout', 'authApi.me', 'sessionsApi.current', 'rolesApi.mine', 'rolesApi.active', 'notificationsApi.list', 'onboardingApi.get', 'privacyApi.preferences', 'privacyApi.consents', 'organizationApi.list', 'individualApi.create', 'individualApi.get', 'individualApi.update', 'individualApi.dashboard', 'influencerApi.create', 'influencerApi.get', 'influencerApi.update', 'influencerApi.categories', 'influencerApi.setCategories', 'influencerApi.languages', 'influencerApi.setLanguages', 'influencerApi.pricing', 'influencerApi.setPricing', 'influencerApi.availability', 'influencerApi.setAvailability', 'influencerApi.dashboard', 'influencerApi.portfolio', 'influencerApi.addPortfolio'])
const rows = []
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
  rows.push({ method: cells[0], endpoint: cells[1].replaceAll('`', ''), role, clientFunction, uiConnected: wired.has(clientFunction), testStatus: live.has(clientFunction) ? 'LIVE_PUBLIC_GET_200' : liveAuth.has(clientFunction) ? 'LIVE_AUTH_2XX' : clientFunction === 'influencerApi.publicProfile' ? 'LIVE_PRIVATE_DENIED_404' : 'NOT_VERIFIED', backendBlocker: clientFunction === 'organizationApi.invite' ? 'Local delivery unavailable' : clientFunction.startsWith('authApi.') && clientFunction.includes('mfa') ? 'Staff enrollment not tested' : '' })
}
if (rows.length !== 73) throw new Error(`Expected 73 operations, found ${rows.length}`)
mkdirSync('docs/api', { recursive: true })
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.json'), JSON.stringify(rows, null, 2) + '\n')
const header = '| API endpoint | Method | Role | Client function | UI connected | Test status | Backend blocker |\n|---|---|---|---|---|---|---|'
const lines = rows.map((row) => `| \`${row.endpoint}\` | ${row.method} | ${row.role} | \`${row.clientFunction}\` | ${row.uiConnected ? 'Wired, unverified' : 'No'} | ${row.testStatus} | ${row.backendBlocker || '—'} |`)
writeFileSync(join('docs', 'api', 'API_INTEGRATION_MATRIX.md'), `# API integration matrix\n\nGenerated from the copied 11 December 2026 contract with \`npm run matrix\`. All 73 client methods are implemented in the central API layer. UI wiring does not imply a verified workflow. Six public-role accounts logged in; individual and influencer self-profile writes were verified on dedicated local accounts. One private influencer profile correctly returned 404 to an unauthenticated public read. Staff MFA, organization writes and other unmarked operations remain unverified.\n\n${header}\n${lines.join('\n')}\n`)
