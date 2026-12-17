import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { customerPageSize, verificationApi } from '../../api/endpoints'
import { Card, Notice, PageTitle, Pagination } from '../../components/ui'
import { errorMessage, hasNextPage, items, label, record } from '../../lib/data'

export default function VerificationPage() {
  const [page, setPage] = useState(1)
  const query = useQuery({ queryKey: ['verification-history', page], queryFn: () => verificationApi.list(page) })
  const requests = items(query.data)

  return <>
    <PageTitle title="Verification history" />
    <Notice>New submissions and resubmissions are unavailable while private document upload and scanning are offline.</Notice>
    <Card className="mt-5">
      {query.isPending ? <p role="status">Loading verification requests…</p>
        : query.isError ? <p role="alert">{errorMessage(query.error)}</p>
          : requests.length === 0 ? <p>No verification requests on this page.</p>
            : <ul className="space-y-3">
              {requests.map(request => typeof request.id === 'string' && <li key={request.id} className="rounded-xl border border-slate-200 p-3">
                <Link className="font-semibold text-violet-700 underline" to={encodeURIComponent(request.id)}>{label(request.type, 'Verification request')}</Link>
                <p>Status {label(request.status, 'unavailable')}</p>
              </li>)}
            </ul>}
      <Pagination page={page} hasNext={query.isSuccess && hasNextPage(query.data, page, customerPageSize, requests.length)} onChange={setPage} />
    </Card>
  </>
}

export function VerificationDetailPage() {
  const { verificationId = '' } = useParams()
  const query = useQuery({ queryKey: ['verification-request', verificationId], queryFn: () => verificationApi.detail(verificationId) })
  const request = record(query.data)

  return <>
    <Link to=".." relative="path" className="mb-4 inline-block font-semibold text-violet-700 underline">Back to verification history</Link>
    <PageTitle title="Verification request" />
    <Card>
      {query.isPending ? <p role="status">Loading verification request…</p>
        : query.isError ? <p role="alert">{errorMessage(query.error)}</p>
          : <dl className="grid gap-2 sm:grid-cols-[auto_1fr]">
            <dt className="font-semibold">Type</dt><dd>{label(request.type)}</dd>
            <dt className="font-semibold">Status</dt><dd>{label(request.status)}</dd>
          </dl>}
    </Card>
  </>
}
