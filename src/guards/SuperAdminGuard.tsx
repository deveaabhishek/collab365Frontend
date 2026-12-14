import { RoleGuard } from './RouteGuards'

export default function SuperAdminGuard() {
  return <RoleGuard role="SUPER_ADMIN" />
}
