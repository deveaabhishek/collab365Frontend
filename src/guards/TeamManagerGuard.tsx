import { RoleGuard } from './RouteGuards'

export default function TeamManagerGuard() {
  return <RoleGuard role="TEAM_MANAGER" />
}
