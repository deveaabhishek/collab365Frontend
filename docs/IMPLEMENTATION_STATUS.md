# Implementation status

Updated 12 December 2026. `UI_IMPLEMENTED` means a request is wired from a screen; it does not mean the live workflow passed acceptance.

## Public homepage design migration

The actual Vite frontend on port 5173 now uses the port 8765 reference design: local logo, hero and six audience photographs, responsive dark purple layout, lavender registration panel, public navigation, and registration CTA. The homepage has no preview controls or password gate. `/login` and `/register` remain the existing auth routes; audience cards preselect supported public roles where applicable, while Companies & Individuals opens role selection. The original 73-operation API client inventory, ten dashboard guards, token handling, and staff MFA code were left intact. See [the screenshot comparison](design-audit/VISUAL_COMPARISON_REPORT.md). Live authenticated workflow acceptance remains as recorded below.

| Area | Frontend status | Backend availability | Evidence / next step |
|---|---|---|---|
| Project foundation, routing, ten role guards | UI_IMPLEMENTED | Documented | Build, typecheck and role guard unit tests pass. |
| Super Admin control panel | UI_IMPLEMENTED; management BACKEND_BLOCKED | Own account, notifications, sessions, roles, categories and health documented; cross-account admin APIs absent | Dedicated guarded workspace, 34 disabled management modules and [audit](tracking/super-admin/FINAL_SUPER_ADMIN_AUDIT.md). Staff MFA live acceptance remains with the authorized account holder. |
| Admin operations workspace | UI_IMPLEMENTED; management BACKEND_BLOCKED | Current-account APIs documented; Admin permissions, scope and management APIs absent | Dedicated ADMIN-only workspace, 36 backend-pending module views and [audit](tracking/admin/FINAL_ADMIN_AUDIT.md). Live Admin MFA acceptance remains with the account holder. |
| Team Manager workspace | UI_IMPLEMENTED; team and task management BACKEND_BLOCKED | Current-account APIs documented; assigned-team, task and review APIs absent | Dedicated TEAM_MANAGER-only workspace, 28 backend-pending module views and [audit](tracking/team-manager/FINAL_TEAM_MANAGER_AUDIT.md). Live Team Manager MFA acceptance remains with the account holder. |
| Team Member workspace | UI_IMPLEMENTED; assigned work and submissions BACKEND_BLOCKED | Current-account APIs documented; member-scoped task and submission APIs absent | Dedicated TEAM_MEMBER-only workspace, 31 backend-pending module views and [audit](tracking/team-member/FINAL_TEAM_MEMBER_AUDIT.md). Live Team Member MFA acceptance remains with the account holder. |
| Health, categories, public roles | LIVE_API_VERIFIED | Available locally | Five public GET routes returned HTTP 200. |
| Registration and public login | UI_IMPLEMENTED | Documented | Six dedicated public-role accounts logged in and `/me` matched each role; registration was not run. |
| Staff MFA | UI_IMPLEMENTED | Configuration reported available in later tracker | Enrollment/challenge UI and local QR generation wired; human factor enrollment unverified. |
| Refresh, logout, role switching | API_CLIENT_IMPLEMENTED | Documented | Memory tokens and single-flight refresh implemented; authenticated acceptance pending. |
| Sessions | UI_IMPLEMENTED | Documented | List, current, detail and revoke controls wired; authenticated acceptance pending. |
| Individual profile | WORKFLOW_VERIFIED | Available locally | Dedicated test account: null read, create, update, read-back and dashboard succeeded. |
| Influencer profile, categories, languages, pricing, availability, portfolio | UI_IMPLEMENTED | Documented | Dedicated test account: create/update, category and language writes, pricing, availability, portfolio add and six reads succeeded. Public read of private profile returned 404. Remaining edit/delete and public-visible paths unverified. |
| Organizations | UI_IMPLEMENTED | Documented | Create, read, update, members, invitations and ownership transfer controls wired; permissions and recent-auth acceptance pending. |
| Organization invitation delivery | CONFIGURATION_BLOCKED | 503 locally per contract | Requires backend delivery configuration. |
| Notifications | UI_IMPLEMENTED | Documented | List, detail, read and preference controls wired; authenticated acceptance pending. |
| Onboarding and privacy | UI_IMPLEMENTED | Documented reads | Onboarding requirements and verification actions, privacy preferences and consents wired; authenticated acceptance pending. |
| Uploads | BACKEND_BLOCKED | Tracker reports partial nonproduction routes | Updated contract and real clean-scan verification required. |
| Campaigns, social, finance, messaging, verification, support, staff tools | BACKEND_BLOCKED | Not mounted in 73-operation guide | Unavailable boundary shown; no guessed API calls. |

## Remaining frontend work

Registration, refresh rotation, role switching, staff MFA, organization writes, notifications mutations and other unmarked API operations still need live acceptance. Fuller presentation of backend data in sessions, notifications, onboarding and privacy, accessibility and responsive audits, and error-state refinement remain frontend work. Do not label a client method complete from its existence alone.
