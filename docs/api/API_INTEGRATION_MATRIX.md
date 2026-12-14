# API integration matrix

Generated from the copied 11 December 2026 contract with `npm run matrix`. All 73 client methods are implemented in the central API layer. UI wiring does not imply a verified workflow. Six public-role accounts logged in; individual and influencer self-profile writes were verified on dedicated local accounts. One private influencer profile correctly returned 404 to an unauthenticated public read. Staff MFA, organization writes and other unmarked operations remain unverified.

| API endpoint | Method | Role | Client function | UI connected | Test status | Backend blocker |
|---|---|---|---|---|---|---|
| `/health` | GET | Public | `healthApi.health` | No | LIVE_PUBLIC_GET_200 | — |
| `/health/live` | GET | Public | `healthApi.live` | No | LIVE_PUBLIC_GET_200 | — |
| `/health/ready` | GET | Public | `healthApi.ready` | No | LIVE_PUBLIC_GET_200 | — |
| `/api/v1/categories` | GET | Public | `catalogApi.categories` | Wired, unverified | LIVE_PUBLIC_GET_200 | — |
| `/api/v1/categories/:categoryId` | GET | Public | `catalogApi.category` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/roles/public` | GET | Public | `catalogApi.roles` | Wired, unverified | LIVE_PUBLIC_GET_200 | — |
| `/api/v1/auth/register` | POST | Public or refresh credential | `authApi.register` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/login` | POST | Public or refresh credential | `authApi.login` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/auth/refresh` | POST | Public or refresh credential | `refreshOnce` | No | NOT_VERIFIED | — |
| `/api/v1/auth/reauthenticate` | POST | Authenticated | `authApi.reauthenticate` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/switch-role` | POST | Authenticated | `authApi.switchRole` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/logout` | POST | Authenticated | `authApi.logout` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/me` | GET | Authenticated | `authApi.me` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/auth/mfa/enrollment/start` | POST | Staff challenge or authorized staff | `authApi.enrollmentStart` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/mfa/enrollment/confirm` | POST | Staff challenge or authorized staff | `authApi.enrollmentConfirm` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/mfa/challenge/verify` | POST | Staff challenge or authorized staff | `authApi.challengeVerify` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/mfa/recovery-requests` | POST | Staff challenge or authorized staff | `authApi.recoveryRequest` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/mfa/recovery-requests/:requestId/approve` | POST | Staff challenge or authorized staff | `authApi.recoveryApprove` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/auth/mfa/status` | GET | Staff challenge or authorized staff | `authApi.mfaStatus` | Wired, unverified | NOT_VERIFIED | Staff enrollment not tested |
| `/api/v1/auth/mfa/factor/replace` | POST | Staff challenge or authorized staff | `authApi.factorReplace` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/sessions` | GET | Authenticated | `sessionsApi.list` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/sessions/current` | GET | Authenticated | `sessionsApi.current` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/sessions/:sessionId` | GET | Authenticated | `sessionsApi.detail` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/sessions/:sessionId` | DELETE | Authenticated | `sessionsApi.revoke` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/sessions/revoke-others` | POST | Authenticated | `sessionsApi.revokeOthers` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/sessions/revoke-all` | POST | Authenticated | `sessionsApi.revokeAll` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/roles/me` | GET | Authenticated | `rolesApi.mine` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/roles/active` | GET | Authenticated | `rolesApi.active` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/individuals/me` | POST | INDIVIDUAL | `individualApi.create` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/individuals/me` | GET | INDIVIDUAL | `individualApi.get` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/individuals/me` | PATCH | INDIVIDUAL | `individualApi.update` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/individuals/me/dashboard` | GET | INDIVIDUAL | `individualApi.dashboard` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me` | POST | INFLUENCER | `influencerApi.create` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me` | GET | INFLUENCER | `influencerApi.get` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me` | PATCH | INFLUENCER | `influencerApi.update` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/categories` | GET | INFLUENCER | `influencerApi.categories` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/categories` | PUT | INFLUENCER | `influencerApi.setCategories` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/languages` | GET | INFLUENCER | `influencerApi.languages` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/languages` | PUT | INFLUENCER | `influencerApi.setLanguages` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/pricing` | GET | INFLUENCER | `influencerApi.pricing` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/pricing` | PUT | INFLUENCER | `influencerApi.setPricing` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/availability` | GET | INFLUENCER | `influencerApi.availability` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/availability` | PUT | INFLUENCER | `influencerApi.setAvailability` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/dashboard` | GET | INFLUENCER | `influencerApi.dashboard` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/portfolio` | GET | INFLUENCER | `influencerApi.portfolio` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/portfolio` | POST | INFLUENCER | `influencerApi.addPortfolio` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/influencers/me/portfolio/:itemId` | PATCH | INFLUENCER | `influencerApi.editPortfolio` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/influencers/me/portfolio/:itemId` | DELETE | INFLUENCER | `influencerApi.deletePortfolio` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/influencers/:id` | GET | Public | `influencerApi.publicProfile` | Wired, unverified | LIVE_PRIVATE_DENIED_404 | — |
| `/api/v1/influencers/:id/portfolio` | GET | Public | `influencerApi.publicPortfolio` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations` | POST | Authorized organization member | `organizationApi.create` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations` | GET | Authorized organization member | `organizationApi.list` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/organizations/:id` | GET | Authorized organization member | `organizationApi.get` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/:id` | PATCH | Authorized organization member | `organizationApi.update` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/:id/members` | GET | Authorized organization member | `organizationApi.members` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/invitations/accept` | POST | Authorized organization member | `organizationApi.acceptInvitation` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/:id/invitations` | POST | Authorized organization member | `organizationApi.invite` | Wired, unverified | NOT_VERIFIED | Local delivery unavailable |
| `/api/v1/organizations/:id/invitations/:invitationId` | DELETE | Authorized organization member | `organizationApi.revokeInvitation` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/:id/ownership-transfers` | POST | Authorized organization member | `organizationApi.transfer` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/organizations/:id/ownership-transfers/:transferId/accept` | POST | Authorized organization member | `organizationApi.acceptTransfer` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications` | GET | Authenticated | `notificationsApi.list` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/notifications/unread-count` | GET | Authenticated | `notificationsApi.unreadCount` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications/:id` | GET | Authenticated | `notificationsApi.get` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications/:id/read` | POST | Authenticated | `notificationsApi.read` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications/read-all` | POST | Authenticated | `notificationsApi.readAll` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications/preferences` | GET | Authenticated | `notificationsApi.preferences` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/notifications/preferences` | PATCH | Authenticated | `notificationsApi.setPreference` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/onboarding` | GET | Authenticated | `onboardingApi.get` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/onboarding/progress` | GET | Authenticated | `onboardingApi.progress` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/onboarding/:role` | GET | Authenticated | `onboardingApi.role` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/onboarding/steps` | POST | Authenticated | `onboardingApi.completeStep` | Wired, unverified | NOT_VERIFIED | — |
| `/api/v1/privacy/preferences` | GET | Authenticated | `privacyApi.preferences` | Wired, unverified | LIVE_AUTH_2XX | — |
| `/api/v1/privacy/consents` | GET | Authenticated | `privacyApi.consents` | Wired, unverified | LIVE_AUTH_2XX | — |
