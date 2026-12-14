import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { influencerApi } from '../../api/endpoints'
import { Card, PageTitle } from '../../components/ui'
import { items, label, record } from '../../lib/data'

export default function PublicInfluencerPage() {
  const { id = '' } = useParams()
  const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const profile = useQuery({ queryKey: ['public-influencer', id], queryFn: () => influencerApi.publicProfile(id), enabled: valid })
  const portfolio = useQuery({ queryKey: ['public-portfolio', id], queryFn: () => influencerApi.publicPortfolio(id), enabled: valid })
  const data = record(profile.data)
  return <main className="mx-auto max-w-5xl px-5 py-12">{!valid ? <Card>Invalid profile link.</Card> : profile.isLoading ? <p>Loading profile…</p> : profile.isError ? <Card>This profile is unavailable.</Card> : <><PageTitle title={label(data.creatorName ?? data.displayName, 'Creator')} description={label(data.headline, '')} /><Card><p className="whitespace-pre-wrap text-slate-600">{label(data.bio, 'No biography has been added.')}</p></Card><h2 className="mb-4 mt-10 text-2xl font-bold">Portfolio</h2>{portfolio.isLoading ? <p>Loading portfolio…</p> : portfolio.isError ? <Card>Portfolio is unavailable.</Card> : items(portfolio.data).length ? <div className="grid gap-4 sm:grid-cols-2">{items(portfolio.data).map((item, index) => <Card key={label(item.id, String(index))}><h3 className="font-semibold">{label(item.title)}</h3>{typeof item.description === 'string' && <p className="mt-2 text-slate-600">{item.description}</p>}{typeof item.contentUrl === 'string' && /^https:\/\//.test(item.contentUrl) && <a href={item.contentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-violet-700">View work</a>}</Card>)}</div> : <Card>No public work has been added.</Card>}</>}</main>
}
