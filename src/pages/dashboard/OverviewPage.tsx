import { ArrowRight, Bell, Building2, CheckCircle2, Settings, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { hasOrganizations, hasProfile, useWorkspace } from '../../features/workspace/workspace'
import { notificationsApi, onboardingApi, influencerApi, individualApi } from '../../api/endpoints'
import { label, record } from '../../lib/data'
import { Card } from '../../components/ui'


const SampleWorkspace = __CM365_PREVIEW_DATA__ ? lazy(() => import('../../features/sample-workspace/SampleWorkspace')) : null

export default function OverviewPage() {
  const { home, user } = useWorkspace()
  const role = user?.activeRole
  const dashboard = useQuery({
    queryKey: ['dashboard', role],
    queryFn: () => role === 'INFLUENCER' ? influencerApi.dashboard() : individualApi.dashboard(),
    enabled: role === 'INFLUENCER' || role === 'INDIVIDUAL',
  })
  const progress = useQuery({ queryKey: ['onboarding-progress'], queryFn: onboardingApi.progress })
  const notifications = useQuery({ queryKey: ['unread-count'], queryFn: notificationsApi.unreadCount })
  if (!user || !role) return null

  const percent = record(progress.data).percent
  const portfolioCount = record(dashboard.data).portfolioCount
  const summary = record(dashboard.data)
  const counts = Object.entries({ ...summary, ...record(summary.counts) }).filter(([key, value]) =>
    (key.endsWith('Count') || Object.hasOwn(record(summary.counts), key)) &&
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0)
  const unread = label(typeof notifications.data === 'number' ? notifications.data : record(notifications.data).count, '')
  const shortcuts = [
    ...(hasProfile(role) ? [{
      href: 'profile', title: role === 'INFLUENCER' ? 'Creator profile' : 'Personal profile',
      description: role === 'INFLUENCER'
        ? typeof portfolioCount === 'number' ? `${portfolioCount} portfolio items · Manage your profile and services.` : 'Edit your profile, portfolio, rates, and availability.'
        : 'Create or update your personal biography.',
      icon: UserRound,
    }] : []),
    ...(hasOrganizations(role) ? [{
      href: 'organizations', title: 'Organizations',
      description: 'Review organization details and members.', icon: Building2,
    }] : []),
    {
      href: 'notifications', title: 'Notifications',
      description: unread === '' ? 'Review your inbox and delivery preferences.' : `${unread} unread · Review your inbox and preferences.`,
      icon: Bell,
    },
    {
      href: 'onboarding', title: 'Onboarding',
      description: typeof percent === 'number' ? `${percent}% complete · Review your checklist.` : 'Review your setup checklist.',
      icon: CheckCircle2,
    },
    {
      href: 'settings', title: 'Account settings',
      description: 'View your sessions, roles, and privacy choices.', icon: Settings,
    },
  ]
  return (
    <>
      <section className="relative overflow-hidden rounded-[1.75rem] bg-[#22143f] px-6 py-9 text-white sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#7141b1,transparent_65%)]" />
        <div className="relative">
          <p className="text-sm font-medium text-violet-200">{role.replaceAll('_', ' ').toLowerCase()} workspace</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
            Welcome{user.displayName ? `, ${user.displayName}` : ''}
          </h1>
          <p className="mt-3 text-violet-100">{user.email}</p>
        </div>
      </section>
      {role === 'INDIVIDUAL' && <Card className="mt-6">
        <h2 className="text-xl font-semibold">Profile activity</h2>
        {dashboard.isPending ? <p role="status">Loading profile activity…</p>
          : dashboard.isError ? <p role="alert">Profile activity is unavailable.</p>
            : counts.length === 0 ? <p>No activity counts are available.</p>
              : <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                {counts.map(([key, value]) => <div key={key}>
                  <dt className="capitalize">{key.replace(/Count$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')}</dt>
                  <dd className="text-xl font-semibold">{label(value)}</dd>
                </div>)}
              </dl>}
      </Card>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shortcuts.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} to={`${home}/${href}`} className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-violet-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-violet-600">
            <div className="flex items-center justify-between">
              <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700"><Icon size={20} aria-hidden="true" /></span>
              <ArrowRight size={18} aria-hidden="true" className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-violet-700" />
            </div>
            <h2 className="mt-4 font-semibold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{description}</p>
          </Link>
        ))}
      </div>
      {SampleWorkspace && <Suspense fallback={<p role="status">Loading sample workspace…</p>}>
        <SampleWorkspace key={role} role={role} view="overview" />
      </Suspense>}
    </>
  )
}
