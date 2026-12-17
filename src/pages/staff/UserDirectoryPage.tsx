import { useQuery } from '@tanstack/react-query'
import { Navigate } from 'react-router-dom'
import type { ApiError } from '../../api/client'
import { tokens } from '../../api/token-manager'
import { Button, Card } from '../../components/ui'
import { apiConfig } from '../../config/env'
import { useAuth } from '../../features/auth/useAuth'
import { userDirectoryService } from '../../features/user-directory/user-directory-service'

const firstPage = { page: 1, size: 20 }

function directoryError(error: ApiError) {
  switch (error.status) {
    case 403: return 'You do not have permission to view this directory.'
    case 404: return 'The directory endpoint could not be found. Check that it is deployed and routed over HTTPS.'
    case 429: return 'Too many requests. Wait before trying again.'
    default: return error.message
  }
}

export default function UserDirectoryPage() {
  const { user } = useAuth()
  const secureOrigin = new URL(apiConfig.baseUrl).protocol === 'https:'
  const directory = useQuery<boolean, ApiError>({
    queryKey: ['user-directory', tokens.generation(), user?.activeRole, firstPage],
    enabled: secureOrigin && (user?.activeRole === 'ADMIN' || user?.activeRole === 'SUPER_ADMIN'),
    queryFn: async ({ signal }) => {
      await userDirectoryService.getUsers(firstPage, signal)
      return true
    },
    retry: false,
    gcTime: 0,
  })

  if (directory.error?.status === 401) return <Navigate to="/login" replace />

  return (
    <section className="space-y-6" aria-labelledby="user-directory-heading">
      <div>
        <h2 id="user-directory-heading" className="text-3xl font-bold tracking-tight">All users</h2>
        <p className="mt-2 text-sm text-[#66576f]">View and manage registered Collabs Moves 365 accounts.</p>
      </div>
      <Card className="!border-[#e0d2eb] !bg-white">
        {!secureOrigin ? <>
          <h3 className="font-bold">User directory unavailable</h3>
          <p className="mt-1 text-sm text-[#66576f]">The user directory requires an HTTPS API origin.</p>
        </> : directory.isFetching ? <div role="status">
          <p className="text-sm text-[#66576f]">Loading user directory…</p>
          <div className="mt-4 h-24 rounded-xl bg-violet-100 motion-safe:animate-pulse" aria-hidden="true" />
        </div> : directory.error ? <>
          <div role="alert">
            <h3 className="font-bold">Unable to load user directory</h3>
            <p className="mt-1 text-sm text-[#66576f]">{directoryError(directory.error)}</p>
            {directory.error.requestId && <p className="mt-2 text-xs text-[#66576f]">Request ID {directory.error.requestId}</p>}
          </div>
          {directory.error.status !== 403 && directory.error.status !== 429 && (
            <Button className="mt-4" type="button" onClick={() => void directory.refetch()}>Retry</Button>
          )}
        </> : <>
          <h3 className="font-bold">Directory response needs verification</h3>
          <p className="mt-1 text-sm text-[#66576f]">
            The directory endpoint responded. The backend response format still needs verification before records can be displayed.
          </p>
          <Button className="mt-4" type="button" onClick={() => void directory.refetch()}>Reload</Button>
        </>}
      </Card>
    </section>
  )
}
