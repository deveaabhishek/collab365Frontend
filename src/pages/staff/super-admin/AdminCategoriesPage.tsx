import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useWorkspaceApi } from '../../../features/workspace/workspace'
import { Card } from '../../../components/ui'
import { items, label } from '../../../lib/data'

export default function AdminCategoriesPage() {
  const [page, setPage] = useState(1)
  const { catalogApi } = useWorkspaceApi()
  const query = useQuery({ queryKey: ['admin-public-categories', page], queryFn: () => catalogApi.categories(page) })
  const categories = items(query.data)
  return <div className="space-y-6"><div><h2 className="text-3xl font-bold tracking-tight">Categories</h2><p className="mt-2 text-[#66576f]">Read-only categories from the documented public catalog API. Category creation and editing need a mounted admin contract.</p></div><Card className="!border-[#e0d2eb] !bg-white"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold">Published categories</h3><button type="button" disabled className="rounded-lg bg-[#e8ddf1] px-4 py-2 text-sm font-semibold text-[#756783]">Add category unavailable</button></div>{query.isLoading ? <p className="mt-5">Loading categories…</p> : query.isError ? <p className="mt-5 text-red-700">Categories could not be loaded.</p> : categories.length ? <ul className="mt-5 divide-y divide-[#e5d9ed]">{categories.map((category, index) => <li key={label(category.id, String(index))} className="py-3"><strong>{label(category.name ?? category.title, 'Category')}</strong>{typeof category.description === 'string' && <p className="mt-1 text-sm text-[#66576f]">{category.description}</p>}</li>)}</ul> : <p className="mt-5 text-[#66576f]">No categories are available on this page.</p>}<div className="mt-5 flex gap-3"><button type="button" disabled={page === 1} className="rounded-lg border border-[#d9c7e8] px-3 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => setPage(page - 1)}>Previous</button><button type="button" disabled={!categories.length} className="rounded-lg border border-[#d9c7e8] px-3 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => setPage(page + 1)}>Next</button></div></Card></div>
}
