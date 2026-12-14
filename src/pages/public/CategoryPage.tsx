import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { catalogApi } from '../../api/endpoints'
import { Card, PageTitle } from '../../components/ui'
import { label, record } from '../../lib/data'

export default function CategoryPage() {
  const { id = '' } = useParams()
  const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  const query = useQuery({ queryKey: ['category', id], queryFn: () => catalogApi.category(id), enabled: valid })
  const category = record(query.data)
  return <main className="mx-auto max-w-4xl px-5 py-12"><Link to="/categories" className="text-sm font-semibold text-violet-700">← All categories</Link>{!valid ? <Card className="mt-6">Invalid category link.</Card> : query.isLoading ? <p className="mt-6">Loading category…</p> : query.isError ? <Card className="mt-6">This category is unavailable.</Card> : <div className="mt-6"><PageTitle title={label(category.name ?? category.title, 'Category')} /><Card><p className="text-slate-600">{label(category.description, 'No description available.')}</p></Card></div>}</main>
}
