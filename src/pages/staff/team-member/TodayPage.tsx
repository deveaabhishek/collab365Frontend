import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'

export default function TeamMemberTodayPage() { return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">Today's work</h2><p className="mt-2 text-[#66576f]">Today’s assigned tasks and deadlines need a member-scoped feed with timezone rules.</p></div><StaffBackendPending workspace="Team Member" description="Today's work cannot be determined without authorized task and schedule data." /></div> }
