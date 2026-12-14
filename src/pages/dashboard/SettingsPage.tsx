import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { sessionsApi, privacyApi, authApi, rolesApi, onboardingApi } from '../../api/endpoints'
import { useAuth } from '../../features/auth/useAuth'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { errorMessage, items, label, record } from '../../lib/data'
import { PUBLIC_ROLES, type PublicRole } from '../../constants/roles'

export default function SettingsPage() {
  const { clear, user } = useAuth()
  const [selectedSession, setSelectedSession] = useState('')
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
  const onboarding = useQuery({ queryKey: ['onboarding-progress'], queryFn: onboardingApi.progress, enabled: !!user && !['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(user.activeRole) })
  const isPublicRole = !!user && PUBLIC_ROLES.some((role) => role === user.activeRole)
  const onboardingAll = useQuery({ queryKey: ['onboarding-all'], queryFn: onboardingApi.get, enabled: isPublicRole })
  const onboardingRole = useQuery({ queryKey: ['onboarding-role', user?.activeRole], queryFn: () => onboardingApi.role(user!.activeRole as PublicRole), enabled: isPublicRole })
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
  async function run(action: () => Promise<unknown>, signOut = false) {
    try {
      await action()
      if (signOut) clear()
      else {
        await client.invalidateQueries({ queryKey: ['sessions'] })
        toast.success('Sessions updated')
      }
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  return (
    <>
      <PageTitle
        title="Account settings"
        description="Review your current session and privacy information."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold">Sessions</h2>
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
                    <br />
                    <span className="text-slate-500">
                      {label(session.createdAt, '')}
                    </span>
                  </span>
                  {typeof session.id === 'string' && (
                    <div className="flex gap-3"><button className="text-sm font-semibold text-violet-700" onClick={() => setSelectedSession(session.id as string)}>Details</button><button className="text-sm font-semibold text-red-600" onClick={() => { if (window.confirm('Revoke this session?')) run(() => sessionsApi.revoke(session.id as string), session.id === record(current.data).id) }}>Revoke</button></div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-slate-600">No session details returned.</p>
          )}
          {selectedSession && <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm">{sessionDetail.isLoading ? 'Loading session details…' : sessionDetail.isError ? 'Session details are unavailable.' : <><p>Role: {label(record(sessionDetail.data).activeRole)}</p><p>Created: {label(record(sessionDetail.data).createdAt)}</p><p>Expires: {label(record(sessionDetail.data).expiresAt)}</p></>}</div>}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => run(sessionsApi.revokeOthers)}>
              Sign out other devices
            </Button>
            <Button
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
              Your privacy preferences are available through the backend.
              Consent changes and data exports are awaiting API support.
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
        <Card><h2 className="text-xl font-semibold">Roles and onboarding</h2><p className="mt-2 text-sm text-slate-600">Active role: {user?.activeRole.replaceAll('_', ' ')}</p>{assignedRoles.isLoading || activeRole.isLoading ? <p className="mt-3">Loading role information…</p> : assignedRoles.isError || activeRole.isError ? <p className="mt-3 text-red-600">Role information is unavailable.</p> : <p className="mt-3 text-sm text-slate-600">Assigned roles: {user?.roles?.join(', ') || 'Unavailable'}</p>}{onboarding.isLoading ? <p className="mt-3">Loading onboarding progress…</p> : onboarding.isError ? <p className="mt-3 text-sm text-slate-500">Onboarding progress is unavailable.</p> : onboarding.isSuccess ? <p className="mt-3 text-sm text-slate-600">Onboarding progress was loaded from the backend.</p> : null}</Card>
        <Card><h2 className="text-xl font-semibold">Privacy consents</h2>{consents.isLoading ? <p className="mt-3">Loading consents…</p> : consents.isError ? <p className="mt-3 text-red-600">Consent records are unavailable.</p> : <p className="mt-3 text-sm text-slate-600">{items(consents.data).length} consent records returned. Consent changes are not supported by the current API.</p>}</Card>
      </div>
      {isPublicRole && <Card className="mt-6"><h2 className="text-xl font-semibold">Onboarding steps</h2>{onboardingAll.isLoading || onboardingRole.isLoading ? <p className="mt-3">Loading steps…</p> : onboardingAll.isError || onboardingRole.isError ? <p className="mt-3 text-red-600">Onboarding steps are unavailable.</p> : <><p className="mt-2 text-sm text-slate-600">{label(record(onboardingRole.data).percent, '0')}% complete for {user?.activeRole.replaceAll('_', ' ')}</p><div className="mt-4 space-y-2">{Array.isArray(record(onboardingRole.data).required) && (record(onboardingRole.data).required as unknown[]).map((step) => { const name = label(step, ''); const remaining = Array.isArray(record(onboardingRole.data).remaining) && (record(onboardingRole.data).remaining as unknown[]).includes(name); return <div key={name} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm"><span>{name.replaceAll('_', ' ')}</span>{remaining ? <Button className="px-3 py-1 text-xs" onClick={async () => { try { await onboardingApi.completeStep(user!.activeRole as PublicRole, name as 'EMAIL_VERIFIED' | 'PROFILE_CREATED' | 'ORGANIZATION_CREATED' | 'MANAGER_PROFILE_CREATED' | 'PHONE_VERIFIED'); await client.invalidateQueries({ queryKey: ['onboarding'] }); toast.success('Step verified') } catch (error) { toast.error(errorMessage(error)) } }}>Verify from account data</Button> : <span className="text-green-700">Complete</span>}</div> })}</div></>}</Card>}
      {isStaff && <Card className="mt-6"><h2 className="text-xl font-semibold">Staff MFA</h2><p className="mt-2 text-sm text-slate-600">Use a current authenticator or recovery code for sensitive changes.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><Input type="password" value={staffPassword} onChange={(event) => setStaffPassword(event.target.value)} placeholder="Current password" /><Input value={staffCode} onChange={(event) => setStaffCode(event.target.value)} placeholder="Authenticator or recovery code" autoComplete="one-time-code" /></div><div className="mt-5"><h3 className="font-semibold">Replace MFA factor</h3><p className="mt-1 text-sm text-slate-600">This signs out all sessions and starts enrollment of a new factor.</p><Button className="mt-3" disabled={!staffPassword || !staffCode} onClick={async () => { if (!window.confirm('Replace your MFA factor and sign out every session?')) return; try { const challenge = await authApi.factorReplace(staffPassword, staffCode); clear({ challenge }) } catch (error) { toast.error(errorMessage(error)) } }}>Replace factor</Button></div>{user?.activeRole === 'SUPER_ADMIN' && <div className="mt-7 border-t pt-5"><h3 className="font-semibold">Approve recovery request</h3><p className="mt-1 text-sm text-slate-600">Enter a recovery request ID provided through an approved channel. A request listing API is not available.</p><Input value={recoveryRequestId} onChange={(event) => setRecoveryRequestId(event.target.value)} placeholder="Recovery request ID" /><Button className="mt-3" disabled={!recoveryRequestId || !staffPassword || !staffCode} onClick={async () => { if (!window.confirm('Approve this MFA recovery request?')) return; try { await authApi.reauthenticate(staffPassword, staffCode); await authApi.recoveryApprove(recoveryRequestId); toast.success('Recovery request approved') } catch (error) { toast.error(errorMessage(error)) } }}>Approve request</Button></div>}</Card>}
    </>
  )
}
