import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { catalogApi } from '../../api/endpoints'
import { Card, PageTitle } from '../../components/ui'
import { items, label } from '../../lib/data'

export default function CategoriesPage() {
  const query = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.categories(),
  })
  const categories = items(query.data)
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <PageTitle
        title="Explore categories"
        description="Browse the categories available on Collabs Moves 365."
      />
      {query.isLoading ? (
        <p>Loading categories…</p>
      ) : query.isError ? (
        <Card>
          <p role="alert">Categories could not be loaded.</p>
          <button
            className="mt-3 text-violet-700"
            onClick={() => query.refetch()}
          >
            Try again
          </button>
        </Card>
      ) : categories.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Card key={label(category.id, String(index))}>
              <h2 className="text-lg font-semibold">
                {label(category.name ?? category.title, 'Category')}
              </h2>
              {typeof category.description === 'string' && (
                <p className="mt-2 text-slate-600">{category.description}</p>
              )}
              {typeof category.id === 'string' && <Link to={`/categories/${category.id}`} className="mt-3 inline-block text-sm font-semibold text-violet-700">View category →</Link>}
            </Card>
          ))}
        </div>
      ) : (
        <Card>No categories are available yet.</Card>
      )}
    </main>
  )
}
