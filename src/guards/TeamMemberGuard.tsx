import { RoleGuard } from './RouteGuards'

export default function TeamMemberGuard() {
  return <RoleGuard role="TEAM_MEMBER" />
}
