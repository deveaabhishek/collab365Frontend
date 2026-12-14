# Route inventory

Public routes: `/`, `/categories`, `/categories/:id`, `/influencers/:id`, `/login`, `/register`, `/forbidden`, and the not-found fallback.

Authenticated route prefixes:

| Active backend role | Prefix | Role-specific screens |
|---|---|---|
| INFLUENCER | `/dashboard/influencer` | Overview, profile, notifications, settings |
| BRAND | `/dashboard/brand` | Overview, organizations, notifications, settings |
| COMPANY | `/dashboard/company` | Overview, organizations, notifications, settings |
| INFLUENCER_MANAGER | `/dashboard/influencer-manager` | Overview, notifications, settings |
| BRAND_MANAGER | `/dashboard/brand-manager` | Overview, organizations, notifications, settings |
| INDIVIDUAL | `/dashboard/individual` | Overview, profile, notifications, settings |
| SUPER_ADMIN | `/staff/super-admin` | Overview, notifications, settings |
| ADMIN | `/staff/admin` | Overview, notifications, settings |
| TEAM_MANAGER | `/staff/team-manager` | Overview, notifications, settings |
| TEAM_MEMBER | `/staff/team-member` | Overview, notifications, settings |

There are 35 usable authenticated path variants and 8 public route patterns, or 43 routable paths including the not-found fallback. The router also declares 15 role-inapplicable child paths that redirect to `/forbidden`. Every authenticated path checks the current `/me` role from this browser session; the backend remains the final authority.
