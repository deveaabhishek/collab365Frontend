import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { useWorkspace, useWorkspaceApi } from '../../features/workspace/workspace'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { errorMessage, items, label, record } from '../../lib/data'
import { PUBLIC_ROLES } from '../../constants/roles'
import { cancelUserDirectoryRequests } from '../../features/user-directory/directory-queries'
import { publishRevocation, revokeSession } from '../../features/auth/session-lifecycle'

export default function SettingsPage() {
  const { clear, home, user } = useWorkspace()
  const { sessionsApi, privacyApi, authApi, rolesApi } = useWorkspaceApi()
  const [selectedSession, setSelectedSession] = useState('')
  const [updatingSessions, setUpdatingSessions] = useState(false)
  const [staffPassword, setStaffPassword] = useState('')
  const [staffCode, setStaffCode] = useState('')
  const [recoveryRequestId, setRecoveryRequestId] = useState('')
  const client = useQueryClient()
  const sessions = useQuery({
    queryKey: ['sessions'],
    queryFn: sessionsApi.list,
  })
  const current = useQuery({
    queryKey: ['current-session'],
    queryFn: sessionsApi.current,
  })
  const sessionDetail = useQuery({ queryKey: ['session-detail', selectedSession], queryFn: () => sessionsApi.detail(selectedSession), enabled: !!selectedSession })
  const privacy = useQuery({
    queryKey: ['privacy-preferences'],
    queryFn: privacyApi.preferences,
  })
  const consents = useQuery({ queryKey: ['privacy-consents'], queryFn: privacyApi.consents })
  const assignedRoles = useQuery({ queryKey: ['assigned-roles'], queryFn: rolesApi.mine })
  const activeRole = useQuery({ queryKey: ['active-role'], queryFn: rolesApi.active })
  const isPublicRole = !!user && PUBLIC_ROLES.some((role) => role === user.activeRole)
  const mfa = useQuery({
    queryKey: ['mfa-status'],
    queryFn: authApi.mfaStatus,
    enabled:
      !!user &&
      ['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(
        user.activeRole,
      ),
  })
  const isStaff = !!user && ['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(user.activeRole)
  async function run(action: () => Promise<unknown>, signOut = false, removedSession?: string) {
    setUpdatingSessions(true)
    try {
      if (signOut) await revokeSession(action)
      else {
        await action()
        publishRevocation()
        setSelectedSession((selected) => !removedSession || selected === removedSession ? '' : selected)
        await Promise.all([
          client.invalidateQueries({ queryKey: ['sessions'] }),
          client.invalidateQueries({ queryKey: ['current-session'] }),
          client.invalidateQueries({ queryKey: ['session-detail'], refetchType: 'none' }),
        ])
        toast.success('Sessions updated')
      }
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setUpdatingSessions(false)
    }
  }
  return (
    <>
      <PageTitle
        title="Account settings"
        description="Review your current session and privacy information."
      />
      <Card className="mb-6">
        <h2 className="text-xl font-semibold">Display name</h2>
        <p className="mt-2 break-words text-sm text-slate-600">
          {user?.displayName?.trim() || 'No display name on file.'}
        </p>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold">Active sessions</h2>
          {sessions.isLoading ? (
            <p className="mt-3">Loading sessions…</p>
          ) : sessions.isError ? (
            <p className="mt-3 text-red-600">Sessions could not be loaded.</p>
          ) : items(sessions.data).length ? (
            <ul className="mt-4 space-y-3">
              {items(sessions.data).map((session, index) => (
                <li
                  key={label(session.id, String(index))}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3"
                >
                  <span className="text-sm">
                    {label(session.deviceName ?? session.userAgent, 'Session')}
                    {typeof session.id === 'string' && session.id === record(current.data).id && (
                      <span className="ml-2 rounded-full bg-violet-100 px-2 py-1 text-xs font-semibold text-violet-800">Current session</span>
                    )}
                    <br />
                    <span className="text-slate-500">
                      {label(session.createdAt, '')}
                    </span>
                  </span>
                  {typeof session.id === 'string' && (
                    <div className="flex gap-3">
                      <button type="button" disabled={updatingSessions} className="text-sm font-semibold text-violet-700" onClick={() => setSelectedSession(session.id as string)}>Details</button>
                      <button type="button" disabled={updatingSessions} className="text-sm font-semibold text-red-600" onClick={() => {
                        if (typeof session.id === 'string' && window.confirm('Revoke this session?')) {
                          const id = session.id
                          run(() => sessionsApi.revoke(id), id === record(current.data).id, id)
                        }
                      }}>Revoke</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-slate-600">No session details returned.</p>
          )}
          {selectedSession && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">{sessionDetail.isLoading ? 'Loading session details…' : sessionDetail.isError ? 'Session details are unavailable.' : <><p>Role: {label(record(sessionDetail.data).activeRole)}</p><p>Created: {label(record(sessionDetail.data).createdAt)}</p><p>Expires: {label(record(sessionDetail.data).expiresAt)}</p></>}</div>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button disabled={updatingSessions} onClick={() => run(sessionsApi.revokeOthers)}>
              Sign out other devices
            </Button>
            <Button
              disabled={updatingSessions}
              className="bg-red-600 hover:bg-red-500"
              onClick={() => {
                if (window.confirm('Sign out of all devices?'))
                  run(sessionsApi.revokeAll, true)
              }}
            >
              Sign out everywhere
            </Button>
          </div>
        </Card>
        <Card>
          <h2 className="text-xl font-semibold">Privacy</h2>
          {privacy.isLoading ? (
            <p className="mt-3">Loading preferences…</p>
          ) : privacy.isError ? (
            <p className="mt-3 text-red-600">
              Privacy preferences are unavailable.
            </p>
          ) : (
            <p className="mt-3 text-slate-600">
              Consent records are available below.
            </p>
          )}
          {mfa.isSuccess && (
            <p className="mt-6 text-sm text-slate-600">
              MFA status: {label(record(mfa.data).status, 'Available')}
            </p>
          )}
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold">Roles</h2>
          <p className="mt-2 text-sm text-slate-600">Active role: {user?.activeRole.replaceAll('_', ' ')}</p>
          {assignedRoles.isLoading || activeRole.isLoading ? <p className="mt-3">Loading role information…</p> : assignedRoles.isError || activeRole.isError ? <p className="mt-3 text-red-600">Role information is unavailable.</p> : <p className="mt-3 text-sm text-slate-600">Assigned roles: {user?.roles?.map((role) => role.replaceAll('_', ' ')).join(', ') || 'Unavailable'}</p>}
          {isPublicRole && <Link to={home + '/onboarding'} className="mt-4 inline-block text-sm font-semibold text-violet-700">View onboarding checklist</Link>}
        </Card>
        <Card><h2 className="text-xl font-semibold">Privacy consents</h2>{consents.isLoading ? <p className="mt-3">Loading consents…</p> : consents.isError ? <p className="mt-3 text-red-600">Consent records are unavailable.</p> : <p className="mt-3 text-sm text-slate-600">{items(consents.data).length} consent records on file.</p>}</Card>
      </div>
      {isStaff && <Card className="mt-6"><h2 className="text-xl font-semibold">Staff MFA</h2><p className="mt-2 text-sm text-slate-600">Use a current authenticator or recovery code for sensitive changes.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input type="password" value={staffPassword} onChange={(event) => setStaffPassword(event.target.value)} placeholder="Current password" /><Input value={staffCode} onChange={(event) => setStaffCode(event.target.value)} placeholder="Authenticator or recovery code" autoComplete="one-time-code" /></div><div className="mt-5"><h3 className="font-semibold">Replace MFA factor</h3><p className="mt-1 text-sm text-slate-600">This signs out all sessions and starts enrollment of a new factor.</p><Button className="mt-3" disabled={!staffPassword || !staffCode} onClick={async () => { if (!window.confirm('Replace your MFA factor and sign out every session?')) return; cancelUserDirectoryRequests(client); try { const challenge = await authApi.factorReplace(staffPassword, staffCode); clear(challenge) } catch (error) { toast.error(errorMessage(error)) } }}>Replace factor</Button></div>{user?.activeRole === 'SUPER_ADMIN' && <div className="mt-7 border-t pt-5"><h3 className="font-semibold">Approve recovery request</h3><p className="mt-1 text-sm text-slate-600">Enter a recovery request ID provided through an approved channel. A request listing API is not available.</p><Input value={recoveryRequestId} onChange={(event) => setRecoveryRequestId(event.target.value)} placeholder="Recovery request ID" /><Button className="mt-3" disabled={!recoveryRequestId || !staffPassword || !staffCode} onClick={async () => { if (!window.confirm('Approve this MFA recovery request?')) return; try { await authApi.reauthenticate(staffPassword, staffCode); await authApi.recoveryApprove(recoveryRequestId); toast.success('Recovery request approved') } catch (error) { toast.error(errorMessage(error)) } }}>Approve request</Button></div>}</Card>}
    </>
  )
}
