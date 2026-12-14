import { RoleGuard } from './RouteGuards'

export default function AdminGuard() {
  return <RoleGuard role="ADMIN" />
}
