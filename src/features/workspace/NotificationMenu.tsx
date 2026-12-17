import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { notificationsApi } from '../../api/endpoints'
import { items, label, record } from '../../lib/data'

export default function NotificationMenu({ home }: { home: string }) {
  const [open, setOpen] = useState(false)
  const unread = useQuery({ queryKey: ['unread-count'], queryFn: notificationsApi.unreadCount })
  const inbox = useQuery({ queryKey: ['notifications', 1], queryFn: () => notificationsApi.list(1), enabled: open })
  const count = record(unread.data).count
  const showBadge = typeof count === 'number' && Number.isSafeInteger(count) && count > 0
  const latest = items(inbox.data).slice(0, 5)

  return <div className="relative" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      event.currentTarget.querySelector('button')?.focus()
    }
  }}>
    <button type="button" aria-expanded={open} aria-controls="notification-preview"
      aria-label={showBadge ? `Notifications, ${count} unread` : 'Notification preview'}
      className="relative rounded-lg p-2 hover:bg-slate-100" onClick={() => setOpen(!open)}>
      <Bell size={20} aria-hidden="true" />
      {showBadge && <span className="absolute -right-1 -top-1 rounded-full bg-violet-700 px-1.5 text-xs font-bold text-white" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
    </button>
    <div id="notification-preview" hidden={!open} className="absolute -right-9 z-10 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-lg sm:right-0 sm:w-72">
      {open && <>
        {inbox.isPending ? <p role="status">Loading notifications…</p>
          : inbox.isError ? <p role="alert">Notifications are unavailable.</p>
            : latest.length ? <ul className="mb-3 space-y-2">
              {latest.map((notification, index) => <li key={label(notification.id, String(index))} className="truncate text-sm">{label(notification.title ?? notification.category, 'Notification')}</li>)}
            </ul> : <p>No notifications.</p>}
        <Link to={`${home}/notifications`} onClick={() => setOpen(false)} className="mt-2 inline-block text-sm font-semibold text-violet-700 underline">View all notifications</Link>
      </>}
    </div>
  </div>
}
