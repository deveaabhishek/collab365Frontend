# Known issues and verification limits

- The copied 11 December account document names an older vault batch. A newer local test-account vault was used after the named file was not found. No credentials were copied into this repository.
- The current contract lists 73 operations. A later tracker describes eight nonproduction upload operations; the frontend does not enable them until an updated contract and genuine clean-scan acceptance are available.
- Public-role login is rate limited to five attempts per minute per local client. The sixth role check initially returned 429 and passed after the window cleared.
- Staff MFA must be completed by each intended account holder. Staff workflows remain unverified.
- Public influencer discovery listing, campaigns, finance, messaging, verification, support and staff business operations lack mounted contracts.
- The first browser load after a reload starts signed out because tokens are intentionally held only in memory.
- An early Playwright failure printed a local test password in tool output. The live test script now reports sanitized login failures. Rotate that dedicated test account password.
