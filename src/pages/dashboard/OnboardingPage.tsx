import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Card, PageTitle } from '../../components/ui'
import { PUBLIC_ROLES } from '../../constants/roles'
import { useWorkspace } from '../../features/workspace/workspace'
import { onboardingApi } from '../../api/endpoints'
import { errorMessage, items, record } from '../../lib/data'

const stepLabels = {
  EMAIL_VERIFIED: 'Verify your email',
  PROFILE_CREATED: 'Create your profile',
  ORGANIZATION_CREATED: 'Create an organization',
  MANAGER_PROFILE_CREATED: 'Create your manager profile',
  PHONE_VERIFIED: 'Verify your phone',
}
type Step = keyof typeof stepLabels

function isStep(value: unknown): value is Step {
  return typeof value === 'string' && Object.hasOwn(stepLabels, value)
}

export default function OnboardingPage() {
  const { home, user } = useWorkspace()
  const role = PUBLIC_ROLES.find((item) => item === user?.activeRole)
  const client = useQueryClient()
  const [checking, setChecking] = useState<Step | null>(null)
  const overview = useQuery({ queryKey: ['onboarding-overview'], queryFn: onboardingApi.get })
  const query = useQuery({
    queryKey: ['onboarding-role', role],
    queryFn: () => role ? onboardingApi.role(role) : null,
    enabled: !!role,
  })
  const progress = record(query.data)
  const required = Array.isArray(progress.required) ? progress.required.filter(isStep) : []
  const remaining = Array.isArray(progress.remaining) ? progress.remaining.filter(isStep) : null
  const ratio = typeof progress.percent === 'number' ? Math.min(100, Math.max(0, progress.percent)) : null
  const otherRoles = items(overview.data).filter(item => PUBLIC_ROLES.some(code => code === item.role && code !== role))

  async function verify(step: Step) {
    if (!role) return
    setChecking(step)
    try {
      await onboardingApi.completeStep(role, step)
      await Promise.all([
        client.invalidateQueries({ queryKey: ['onboarding-role', role] }),
        client.invalidateQueries({ queryKey: ['onboarding-progress'] }),
        client.invalidateQueries({ queryKey: ['onboarding-overview'] }),
      ])
      toast.success('Step verified')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setChecking(null)
    }
  }

  return (
    <>
      <PageTitle title="Onboarding" description="Review the setup requirements for your active role." />
      <Card className="max-w-3xl">
        {query.isLoading ? <p role="status">Loading checklist…</p> : query.isError ? (
          <div role="alert">
            <p>Your checklist could not be loaded.</p>
            <Button className="mt-3" onClick={() => query.refetch()}>Try again</Button>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-semibold">Setup checklist</h2>
            {ratio !== null && <div className="mt-4">
              <label htmlFor="setup-progress" className="text-sm font-medium text-slate-600">{ratio}% complete</label>
              <progress id="setup-progress" className="mt-1 block h-2 w-full accent-violet-600" max={100} value={ratio} />
            </div>}
            {required.length > 0 && remaining ? (
              <ul className="mt-5 divide-y divide-slate-200">
                {required.map((step) => {
                  const pending = remaining.includes(step)
                  const destination = step === 'PROFILE_CREATED' ? 'profile' : step === 'ORGANIZATION_CREATED' ? 'organizations' : null
                  return (
                    <li key={step} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <span className="flex items-center gap-3 font-medium">
                        {pending ? <Circle size={18} className="text-slate-400" aria-hidden="true" /> : <Check size={18} className="text-emerald-700" aria-hidden="true" />}
                        {stepLabels[step]}
                      </span>
                      {pending ? (
                        <div className="flex flex-wrap items-center gap-3">
                          {destination && <Link to={`${home}/${destination}`} className="text-sm font-semibold text-violet-700">Open {destination}</Link>}
                          <Button className="text-sm" disabled={checking !== null} onClick={() => verify(step)}>{checking === step ? 'Checking…' : 'Verify step'}</Button>
                        </div>
                      ) : <span className="text-sm font-semibold text-emerald-700">Complete</span>}
                    </li>
                  )
                })}
              </ul>
            ) : <p className="mt-4 text-sm text-slate-600">No setup steps are available for this role.</p>}
          </>
        )}
      </Card>
      {otherRoles.length > 0 && <Card className="mt-5 max-w-3xl">
        <h2 className="text-xl font-semibold">Other assigned roles</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {otherRoles.map(item => <li key={String(item.role)}>
            {String(item.role).replaceAll('_', ' ')}
            {typeof item.percent === 'number' ? ` · ${Math.min(100, Math.max(0, item.percent))}% complete` : ''}
          </li>)}
        </ul>
      </Card>}
    </>
  )
}
