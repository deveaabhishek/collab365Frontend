# Page tracker

Seven protected route definitions serve 40 configured destinations: the dashboard, 34 module views, roles, categories, health, notifications and settings. All management module views show a backend-pending state and issue no admin requests.

| Page group | Count | State |
|---|---:|---|
| Dashboard | 1 | UI_IMPLEMENTED |
| Management modules | 34 | UI_IMPLEMENTED; BACKEND_BLOCKED for data/actions |
| Roles, categories and health | 3 | UI_IMPLEMENTED |
| Own notifications and settings | 2 | Existing pages reused |

See the [route inventory](../../super-admin/SUPER_ADMIN_ROUTE_INVENTORY.md).
