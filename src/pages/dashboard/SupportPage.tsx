import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { customerPageSize, supportApi } from '../../api/endpoints'
import { Button, Card, Input, PageTitle, Pagination } from '../../components/ui'
import { errorMessage, hasNextPage, items, label, record } from '../../lib/data'

const textarea = 'mt-2 min-h-28 w-full rounded-xl border border-slate-300 p-3'

export default function SupportPage() {
  const [page, setPage] = useState(1)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const client = useQueryClient()
  const tickets = useQuery({ queryKey: ['support-tickets', page], queryFn: () => supportApi.list(page) })
  const create = useMutation({
    mutationFn: supportApi.create,
    onSuccess: () => client.invalidateQueries({ queryKey: ['support-tickets'] }),
  })
  const list = items(tickets.data)

  function submit(event: FormEvent) {
    event.preventDefault()
    create.mutate({ subject: subject.trim(), description: description.trim() }, {
      onSuccess: () => {
        setSubject('')
        setDescription('')
        setPage(1)
      },
    })
  }

  return <>
    <PageTitle title="My support tickets" />
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <h2 className="text-xl font-semibold">Your tickets</h2>
        {tickets.isPending ? <p role="status">Loading tickets…</p>
          : tickets.isError ? <p role="alert">{errorMessage(tickets.error)}</p>
            : list.length === 0 ? <p>No tickets on this page.</p>
              : <ul className="mt-4 space-y-3">
                {list.map(ticket => typeof ticket.id === 'string' && <li key={ticket.id} className="rounded-xl border border-slate-200 p-3">
                  <Link className="font-semibold text-violet-700 underline" to={encodeURIComponent(ticket.id)}>
                    {label(ticket.subject, 'Support ticket')}
                  </Link>
                  {typeof ticket.status === 'string' && <p className="text-sm text-slate-600">{ticket.status}</p>}
                </li>)}
              </ul>}
        <Pagination page={page} hasNext={tickets.isSuccess && hasNextPage(tickets.data, page, customerPageSize, list.length)} onChange={setPage} />
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Create a support ticket</h2>
        <form className="mt-4 space-y-4" onSubmit={submit}>
          <label className="block text-sm font-medium">Subject
            <Input required minLength={3} maxLength={240} value={subject} onChange={event => setSubject(event.target.value)} />
          </label>
          <label className="block text-sm font-medium">Description
            <textarea required minLength={10} maxLength={10000} className={textarea} value={description} onChange={event => setDescription(event.target.value)} />
          </label>
          {create.isError && <p role="alert">{errorMessage(create.error)}</p>}
          {create.isSuccess && <p role="status">Ticket created.</p>}
          <Button type="submit" disabled={create.isPending || subject.trim().length < 3 || description.trim().length < 10}>Create ticket</Button>
        </form>
      </Card>
    </div>
  </>
}

export function SupportDetailPage() {
  const { ticketId = '' } = useParams()
  return <Conversation key={ticketId} id={ticketId} />
}

function Conversation({ id }: { id: string }) {
  const [page, setPage] = useState(1)
  const [body, setBody] = useState('')
  const client = useQueryClient()
  const ticket = useQuery({ queryKey: ['support-ticket', id], queryFn: () => supportApi.detail(id) })
  const history = useQuery({ queryKey: ['support-messages', id, page], queryFn: () => supportApi.messages(id, page), enabled: ticket.isSuccess })
  const reply = useMutation({
    mutationFn: (message: string) => supportApi.reply(id, message),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['support-messages', id] }),
        client.invalidateQueries({ queryKey: ['support-ticket', id] }),
        client.invalidateQueries({ queryKey: ['support-tickets'] }),
      ])
    },
  })
  const details = record(ticket.data)
  const messages = items(history.data)

  return <>
    <Link to=".." relative="path" className="mb-4 inline-block font-semibold text-violet-700 underline">Back to support tickets</Link>
    <PageTitle title={label(details.subject, 'Support ticket')} />
    {ticket.isPending ? <p role="status">Loading ticket…</p>
      : ticket.isError ? <p role="alert">{errorMessage(ticket.error)}</p>
        : <>
          <Card>
            {typeof details.status === 'string' && <p className="font-semibold">{details.status}</p>}
            {typeof details.description === 'string' && <p className="mt-2 whitespace-pre-wrap break-words">{details.description}</p>}
          </Card>
          <Card className="mt-5">
            <h2 className="text-xl font-semibold">Conversation history</h2>
            {history.isPending ? <p role="status">Loading messages…</p>
              : history.isError ? <p role="alert">{errorMessage(history.error)}</p>
                : messages.length === 0 ? <p>No messages on this page.</p>
                  : <ul className="mt-4 divide-y divide-slate-200">
                    {messages.map((message, index) => <li key={label(message.id, String(index))} className="py-3 whitespace-pre-wrap break-words">{label(message.body, 'Message unavailable')}</li>)}
                  </ul>}
            <Pagination page={page} hasNext={history.isSuccess && hasNextPage(history.data, page, customerPageSize, messages.length)} onChange={setPage} />
            <form className="mt-5 space-y-3" onSubmit={event => {
              event.preventDefault()
              reply.mutate(body.trim(), { onSuccess: () => setBody('') })
            }}>
              <label htmlFor="support-reply" className="block text-sm font-medium">Reply</label>
              <textarea id="support-reply" className={textarea} required maxLength={10000} value={body} onChange={event => setBody(event.target.value)} />
              {reply.isError && <p role="alert">{errorMessage(reply.error)}</p>}
              {reply.isSuccess && <p role="status">Reply sent.</p>}
              <Button type="submit" disabled={reply.isPending || !body.trim()}>Send reply</Button>
            </form>
          </Card>
        </>}
  </>
}
