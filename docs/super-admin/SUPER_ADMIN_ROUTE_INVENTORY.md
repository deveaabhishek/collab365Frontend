# Super Admin route inventory

All routes below are children of the existing `AuthGuard` and dedicated `SuperAdminGuard`.

| Route | View | API |
|---|---|---|
| `/staff/super-admin` | Control center | Own account checks and `/health/ready` |
| `/staff/super-admin/modules/:slug` | 34 configured management views | No admin API requests; actions disabled |
| `/staff/super-admin/roles` | Ten documented roles and own role status | `/roles/me`, `/roles/active` |
| `/staff/super-admin/invitations` | Invitation type review and availability | [Platform invitation API pending](INVITATIONS_ONBOARDING.md) |
| `/staff/super-admin/categories` | Read-only public categories | `/categories` |
| `/staff/super-admin/health` | Three live health checks | `/health`, `/health/live`, `/health/ready` |
| `/staff/super-admin/notifications` | Own notifications | Existing notifications APIs |
| `/staff/super-admin/settings` | Own sessions, privacy and MFA | Existing account APIs |

Unknown module slugs show an unavailable message. Unknown child routes redirect inside the protected Super Admin tree. The other nine dashboard route trees retain their existing layout and guards.

The development-only Super Admin preview uses the same relative paths under `/preview/super-admin` with its isolated sample API.

## Management route slugs

Each slug below resolves at `/staff/super-admin/modules/<slug>`. All 34 are existing backend-pending views.

| Original sidebar group | Slugs |
|---|---|
| Overview | `platform-activity` |
| User management | `users`, `influencers`, `brands`, `companies`, `influencer-managers`, `brand-managers`, `individuals`, `organizations` |
| Staff management | `administrators`, `team-managers`, `team-members`, `teams` |
| Business management | `campaigns`, `applications`, `collaborations`, `contracts`, `deliverables`, `verification` |
| Finance | `financial-dashboard`, `payments`, `transactions`, `refunds`, `payouts`, `commissions`, `invoices`, `subscriptions`, `reconciliation` |
| Platform management | `content`, `support`, `reports`, `audit-logs`, `security-events`, `general-settings` |

The original layout matched active destinations with React Router `NavLink`, kept its own collapse state and used a drawer below the desktop breakpoint. Other staff roles use `StaffWorkspaceLayout` and their own route guards. The API client attaches in-memory credentials and React Query shares the unread-count request with the notifications page.

## Sidebar navigation contract

The sidebar reads its local tree from `navigationRepository`. `resolveNavigation` accepts this proposed version 1 response as an optional overlay when an authorized navigation API is available.

```json
{
  "version": 1,
  "navigation": [
    {
      "id": "system-security",
      "label": "System & Security",
      "icon": "settings",
      "order": 60,
      "children": [
        {
          "id": "my-account",
          "children": [
            {
              "id": "notifications",
              "routeId": "super-admin.notifications",
              "badgeKey": "notifications.unread",
              "enabled": true
            }
          ]
        }
      ]
    }
  ]
}
```

Use stable local IDs at each tree level. Omitted nodes keep their local configuration. Explicitly disabling a node hides its subtree. Unknown IDs are ignored, unknown icons keep the local icon, and mismatched route IDs exclude the affected node. Empty groups are hidden. Unsupported versions use the local tree.

Route guards, route availability, and badge bindings come from the local catalogue and authenticated role. A visibility setting can hide an approved destination. Adding a workflow requires a registered frontend route, a mounted API contract, and backend permission and scope enforcement.

The mounted contract and completion tracker document no menu endpoint or authorized management-count endpoint. The `notifications.unread` badge shares the authenticated `GET /api/v1/notifications/unread-count` query and its existing mutation invalidation. Zero is displayed as a count and unavailable data uses a dash. Existing management routes remain visible as backend-pending screens. A Company Collaborations category can be configured when the application has registered destinations for it.
