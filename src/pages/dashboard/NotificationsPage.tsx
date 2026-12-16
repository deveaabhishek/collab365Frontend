import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useWorkspaceApi } from '../../features/workspace/workspace'
import { Button, Card, PageTitle } from '../../components/ui'
import { errorMessage, items, label, record } from '../../lib/data'

export default function NotificationsPage() {
  const { notificationsApi } = useWorkspaceApi()
  const [page, setPage] = useState(1)
  const [selectedNotification, setSelectedNotification] = useState('')
  const [category, setCategory] = useState<'TRANSACTIONAL' | 'MARKETING'>('MARKETING')
  const [channel, setChannel] = useState<'IN_APP' | 'EMAIL' | 'SMS'>('IN_APP')
  const [enabled, setEnabled] = useState(true)
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['notifications', page],
    queryFn: () => notificationsApi.list(page),
  })
  const count = useQuery({
    queryKey: ['unread-count'],
    queryFn: notificationsApi.unreadCount,
  })
  const preferences = useQuery({ queryKey: ['notification-preferences'], queryFn: notificationsApi.preferences })
  const detail = useQuery({ queryKey: ['notification-detail', selectedNotification], queryFn: () => notificationsApi.get(selectedNotification), enabled: !!selectedNotification })
  async function run(action: () => Promise<unknown>) {
    try {
      await action()
      await client.invalidateQueries({ queryKey: ['notifications'] })
      await client.invalidateQueries({ queryKey: ['unread-count'] })
      await client.invalidateQueries({ queryKey: ['notification-detail'] })
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  const list = items(query.data)
  return (
    <>
      <PageTitle
        title="Notifications"
        description={`Unread: ${label(typeof count.data === 'number' ? count.data : (count.data as Record<string, unknown> | undefined)?.count, '—')}`}
      />
      <div className="mb-5 flex gap-3">
        <Button disabled={query.isLoading || query.isError || record(count.data).count === 0 || count.data === 0} onClick={() => run(notificationsApi.readAll)}>
          Mark all as read
        </Button>
      </div>
      {query.isLoading ? (
        <p>Loading notifications…</p>
      ) : query.isError ? (
        <Card>Notifications could not be loaded.</Card>
      ) : list.length ? (
        <div className="space-y-3">
          {list.map((item, index) => (
            <Card key={label(item.id, String(index))}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">
                    {label(item.title ?? item.category, 'Notification')}
                  </h2>
                  <p className="mt-1 text-slate-600">
                    {label(item.message ?? item.body, '')}
                  </p>
                </div>
                {typeof item.id === 'string' && (
                  <div className="flex shrink-0 gap-3"><button className="text-sm font-semibold text-violet-700" onClick={() => setSelectedNotification(item.id as string)}>Details</button>{!item.readAt && <button className="text-sm font-semibold text-violet-700" onClick={() => run(() => notificationsApi.read(item.id as string))}>Mark read</button>}</div>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>No notifications on this page.</Card>
      )}
      {selectedNotification && <Card className="mt-5"><h2 className="font-semibold">Notification details</h2>{detail.isLoading ? <p>Loading…</p> : detail.isError ? <p>Details are unavailable.</p> : <p className="mt-2 text-slate-600">{label(record(detail.data).message ?? record(detail.data).body, 'No message.')}</p>}</Card>}
      <div className="mt-5 flex gap-3">
        <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <Button disabled={query.isLoading || query.isError || list.length < 20} onClick={() => setPage(page + 1)}>
          Next
        </Button>
      </div>
      <Card className="mt-8">
        <h2 className="text-xl font-semibold">Notification preferences</h2>
        <p className="mt-2 text-sm text-slate-600">Security notifications are required and cannot be disabled.</p>
        {preferences.isLoading ? <p className="mt-3">Loading preferences…</p> : preferences.isError ? <p className="mt-3 text-red-600">Preferences are unavailable.</p> : <p className="mt-3 text-sm text-slate-600">{items(preferences.data).length} preference records returned.</p>}
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">Category<select className="block rounded-lg border p-2" value={category} onChange={(event) => setCategory(event.target.value as 'TRANSACTIONAL' | 'MARKETING')}><option>TRANSACTIONAL</option><option>MARKETING</option></select></label>
          <label className="text-sm">Channel<select className="block rounded-lg border p-2" value={channel} onChange={(event) => setChannel(event.target.value as 'IN_APP' | 'EMAIL' | 'SMS')}><option>IN_APP</option><option>EMAIL</option><option>SMS</option></select></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} /> Enabled</label>
          <Button onClick={() => run(async () => { await notificationsApi.setPreference({ category, channel, enabled }); await client.invalidateQueries({ queryKey: ['notification-preferences'] }) })}>Save preference</Button>
        </div>
      </Card>
    </>
  )
}
