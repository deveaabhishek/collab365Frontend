import StaffBackendPending from '../../../features/staff-shared/StaffBackendPending'

export default function MyActivityPage() {
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">My activity</h2><p className="mt-2 max-w-3xl text-[#66576f]">An authorized account or Admin activity feed is not mounted.</p></div><StaffBackendPending description="Activity records need a documented account-scoped feed and audit contract." /></div>
}
