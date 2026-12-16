# Staff navigation route and permission inventory

The router uses `AuthGuard` and the existing exact active-role guard for each workspace. The active role comes from the authenticated `/me` response. Team Manager has its own guarded path and page modules within the Admin workspace experience.

| Role and base path | Existing pages under that base | Documented data |
|---|---|---|
| SUPER_ADMIN · `/staff/super-admin` | Dashboard, `roles`, `invitations`, `categories`, `health`, `notifications`, `settings`, `modules/:slug` (34) | Own account and roles, public catalog and health. Platform invitations are backend pending. |
| ADMIN · `/staff/admin` | Dashboard, `activity`, `permissions`, `categories`, `health`, `notifications`, `settings`, `modules/:slug` (36) | Own account and roles, public catalog and health |
| TEAM_MANAGER · `/staff/team-manager` | Dashboard, `activity`, `permissions`, `notifications`, `settings`, `modules/:slug` (28) | Own account and roles, public readiness |
| TEAM_MEMBER · `/staff/team-member` | Dashboard, `today`, `activity`, `permissions`, `notifications`, `settings`, `modules/:slug` (31) | Own account and roles, public readiness |

- **Admin modules.** Eight user directories, five team and task views, six campaign views, six verification and moderation views, three support views, four reports, and four restricted finance views. Existing finance deep links resolve to backend-pending pages. Menu visibility for those four routes requires an authorized finance contract.
- **Team Manager modules.** Four assigned-team views, seven task views, three review views, six assigned operations views, three communication views, and five reports. These views use Team Manager page modules and require assigned scope when data APIs become available.
- **Team Member modules.** Eight task views, five submission views, seven assigned operations views, three team relationship views, four communication views, and four personal reports. Verification and moderation task deep links are retained, with their menu entries hidden pending explicit scope and audit contracts.
- **Super Admin modules.** See the [complete route inventory](../super-admin/SUPER_ADMIN_ROUTE_INVENTORY.md).

All management module URLs render existing unavailable states and disabled actions. My activity and Today's work also lack data APIs. My permissions can show current role information, with action grants and work scope pending. The canonical mounted contract and later completion tracker document no menu, staff operations, task, messaging, finance, campaign, or management-count API. Current-account unread notifications are the documented count.

Before this redesign, Admin, Team Manager, and Team Member shared a flat layout with bullet links. Super Admin used separate expandable navigation and an icon rail. Both used the same workspace session and React Query conventions.

## Shared sidebar and future metadata

`staff-routes.ts` registers stable route IDs, allowed workspace roles, availability, and badge bindings. The three presentation files define Super Admin, Admin with Team Manager assignments, and Team Member navigation. The sidebar renders the resolved tree for the authenticated active role.

The local repository is the current source. A future authorized response can provide version 1 presentation overrides. This example renames a registered Team Operations leaf while keeping its Admin route binding.

```json
{
  "version": 1,
  "role": "ADMIN",
  "navigation": [
    {
      "id": "team-operations",
      "label": "Team Operations",
      "icon": "users-round",
      "order": 30,
      "children": [
        {
          "id": "task-management",
          "children": [
            {
              "id": "task-reviews",
              "label": "Review Queue",
              "routeId": "admin.task-reviews",
              "enabled": true
            }
          ]
        }
      ]
    }
  ]
}
```

The adapter accepts metadata for approved tree IDs and keeps omitted entries local. It ignores role-mismatched or unsupported versions, falls back to a local icon for an unknown icon, and drops a node whose supplied route ID disagrees with its registered destination. Explicit visibility restrictions can hide approved nodes. Local exclusions and route guards still apply. Workflow APIs must enforce the active role, action permission, and object scope.

All four roles share `GET /api/v1/notifications/unread-count` with the notifications page and its mutation invalidation. The sidebar distinguishes loading, zero, unavailable data, and forbidden responses. Tasks, approvals, applications, messaging, feedback, deadlines, and reports require mounted scoped APIs before counts, filters, or operational controls can be enabled.
