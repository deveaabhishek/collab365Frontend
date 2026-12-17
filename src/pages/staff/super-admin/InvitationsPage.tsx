import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'

export default function InvitationsPage() {
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold tracking-tight">Platform invitations unavailable</h2>
      <StaffBackendPending workspace="Super Admin" description="Staff invitations require a platform invitation service and configured email delivery. Organization invitations apply to a specific organization." />
    </div>
  )
}
