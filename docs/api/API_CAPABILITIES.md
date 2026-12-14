# API capabilities

The 73-operation endpoint guide is the mounted-route baseline. Thirty-five distinct operations have local HTTP evidence: five public 200 reads, 29 authenticated 2xx operations and one expected 404 for a private influencer profile. Six public-role accounts logged in with the correct `/me` role. Individual and influencer browser login, profile display and logout passed. The individual self-profile workflow and parts of the influencer self-profile workflow were verified on dedicated accounts. Invitation delivery requires configuration.

The later completion tracker reports eight nonproduction upload operations and a configured development MFA key, while the earlier endpoint guide lists uploads as unmounted and the MFA key as absent. The upload UI remains disabled until an updated contract and genuine clean-scan acceptance are provided. Staff MFA is wired but requires a human account holder to enroll and verify a factor.

See the machine-readable [capability registry](../../src/api/capabilities/api-capabilities.ts) and [all-operation matrix](API_INTEGRATION_MATRIX.md).
