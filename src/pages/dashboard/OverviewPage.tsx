import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../features/auth/useAuth'
import { influencerApi, individualApi, onboardingApi } from '../../api/endpoints'
import { Card, Notice, PageTitle } from '../../components/ui'
import { FeatureUnavailable } from '../../components/FeatureUnavailable'
import { rolePath } from '../../constants/roles'

export default function OverviewPage() {
  const { user } = useAuth()
  const role = user?.activeRole
  const dashboard = useQuery({ queryKey: ['dashboard', role], queryFn: () => role === 'INFLUENCER' ? influencerApi.dashboard() : individualApi.dashboard(), enabled: role === 'INFLUENCER' || role === 'INDIVIDUAL' })
  const onboarding = useQuery({ queryKey: ['onboarding', role], queryFn: onboardingApi.progress, enabled: !!role && !['SUPER_ADMIN', 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'].includes(role) })
  if (!role) return null
  const base = rolePath[role]
  return <><PageTitle title={`Welcome${user?.displayName ? `, ${user.displayName}` : ''}`} description={`Your ${role.replaceAll('_', ' ').toLowerCase()} workspace`} /><div className="grid gap-5 lg:grid-cols-2"><Card><h2 className="text-xl font-semibold">Your workspace</h2><p className="mt-2 text-slate-600">{role === 'INFLUENCER' ? 'Manage your creator profile and public work.' : role === 'INDIVIDUAL' ? 'Keep your personal profile up to date.' : role === 'BRAND' || role === 'COMPANY' ? 'Manage your organization and members.' : 'Your account is active. Business tools for this role are awaiting backend support.'}</p>{(role === 'INFLUENCER' || role === 'INDIVIDUAL') && <Link className="mt-4 inline-block font-semibold text-violet-700" to={`${base}/profile`}>Open profile →</Link>}{(role === 'BRAND' || role === 'COMPANY' || role === 'BRAND_MANAGER') && <Link className="mt-4 inline-block font-semibold text-violet-700" to={`${base}/organizations`}>Open organizations →</Link>}</Card><Card><h2 className="text-xl font-semibold">Account</h2><p className="mt-2 text-slate-600">Signed in as {user?.email || 'your account'}</p><Link className="mt-4 inline-block font-semibold text-violet-700" to={`${base}/settings`}>Manage sessions →</Link></Card></div>{dashboard.isLoading && <p className="mt-6">Loading dashboard…</p>}{dashboard.isError && <Notice>Dashboard data is unavailable. Your profile may need to be created first.</Notice>}{onboarding.isError && <p className="mt-6 text-sm text-slate-500">Onboarding status is unavailable.</p>}{!['INFLUENCER', 'INDIVIDUAL', 'BRAND', 'COMPANY'].includes(role) && <div className="mt-6"><Notice>Additional business features for this role are pending backend APIs.</Notice></div>}<div className="mt-6 grid gap-5 lg:grid-cols-2"><FeatureUnavailable title="Campaigns" /><FeatureUnavailable title="Messaging" /></div></>
}
