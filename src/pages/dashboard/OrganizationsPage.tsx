import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { authApi, organizationApi } from '../../api/endpoints'
import { useAuth } from '../../features/auth/useAuth'
import { Button, Card, Input, Notice, PageTitle } from '../../components/ui'
import { errorMessage, items, label, record } from '../../lib/data'

export default function OrganizationsPage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['organizations', user?.activeRole],
    queryFn: organizationApi.list,
  })
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [selected, setSelected] = useState('')
  const [email, setEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'EDITOR' | 'VIEWER'>('VIEWER')
  const [invitationToken, setInvitationToken] = useState('')
  const [revokeInvitationId, setRevokeInvitationId] = useState('')
  const [updatedName, setUpdatedName] = useState('')
  const [recipientId, setRecipientId] = useState('')
  const [password, setPassword] = useState('')
  const [transferId, setTransferId] = useState('')
  const details = useQuery({ queryKey: ['organization', selected], queryFn: () => organizationApi.get(selected), enabled: !!selected })
  const members = useQuery({
    queryKey: ['members', selected],
    queryFn: () => organizationApi.members(selected),
    enabled: !!selected,
  })
  async function run(action: () => Promise<unknown>) {
    try {
      await action()
      await client.invalidateQueries({ queryKey: ['organizations'] })
      await client.invalidateQueries({ queryKey: ['members'] })
      await client.invalidateQueries({ queryKey: ['organization'] })
      await client.invalidateQueries({ queryKey: ['onboarding-progress'] })
      await client.invalidateQueries({ queryKey: ['onboarding-role', user?.activeRole] })
      toast.success('Request completed')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  const type = user?.activeRole === 'COMPANY' ? 'COMPANY' : 'BRAND'
  const canCreate = user?.activeRole === 'BRAND' || user?.activeRole === 'COMPANY'
  return (
    <>
      <PageTitle
        title="Organizations"
        description="Create an organization and manage the memberships available to your role."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold">Your organizations</h2>
          {query.isLoading ? (
            <p className="mt-3">Loading…</p>
          ) : query.isError ? (
            <Notice>Organizations could not be loaded.</Notice>
          ) : items(query.data).length ? (
            <div className="mt-4 space-y-2">
              {items(query.data).map((item, index) => (
                <button
                  key={label(item.id, String(index))}
                  onClick={() => setSelected(label(item.id, ''))}
                  className={`block w-full rounded-xl border p-3 text-left ${selected === item.id ? 'border-violet-500 bg-violet-50' : 'border-slate-200'}`}
                >
                  {label(item.name)}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-slate-600">No organizations available.</p>
          )}
          {canCreate && <><h3 className="mt-7 font-semibold">Create an organization</h3>
          <div className="mt-3 space-y-3">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Organization name"
            />
            <Input
              value={slug}
              onChange={(event) => setSlug(event.target.value.toLowerCase())}
              placeholder="organization-slug"
            />
            <Button
              disabled={
                !name.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
              }
              onClick={() =>
                run(() =>
                  organizationApi.create({ name: name.trim(), slug, type }),
                )
              }
            >
              Create {type.toLowerCase()}
            </Button>
          </div></>}
        </Card>
        <Card>
          <h2 className="text-xl font-semibold">Members and invitations</h2>
          {!selected ? (
            <p className="mt-3 text-slate-600">
              Select an organization to see its members.
            </p>
          ) : (
            <>
              <p className="mt-3 text-sm text-slate-500">Members</p>
              {members.isLoading ? (
                <p>Loading…</p>
              ) : members.isError ? (
                <Notice>
                  Member list is unavailable for this role or organization.
                </Notice>
              ) : items(members.data).length ? (
                <ul className="mt-2 space-y-2">
                  {items(members.data).map((member, index) => (
                    <li
                      key={label(member.id, String(index))}
                      className="rounded-xl border p-3"
                    >
                      {label(
                        member.email ?? member.displayName ?? member.userId,
                        'Member',
                      )}{' '}
                      · {label(member.role, 'Role unavailable')}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2">No members returned.</p>
              )}
              <div className="mt-6 space-y-3">
                <h3 className="font-semibold">Invite a member</h3>
                <Notice>
                  Invitation delivery on EC2 requires email provider configuration.
                </Notice>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="member@example.com"
                />
                <select
                  value={inviteRole}
                  onChange={(event) =>
                    setInviteRole(event.target.value as 'EDITOR' | 'VIEWER')
                  }
                  className="rounded-xl border p-2"
                >
                  <option>VIEWER</option>
                  <option>EDITOR</option>
                </select>
                <Button
                  disabled={!email.includes('@')}
                  onClick={() =>
                    run(() =>
                      organizationApi.invite(selected, email, inviteRole),
                    )
                  }
                >
                  Send invitation
                </Button>
                <div className="border-t pt-4"><p className="mb-2 text-sm text-slate-600">To cancel a known invitation, enter its ID.</p><Input value={revokeInvitationId} onChange={(event) => setRevokeInvitationId(event.target.value)} placeholder="Invitation ID" /><Button className="mt-3 bg-red-600 hover:bg-red-500" disabled={!revokeInvitationId} onClick={() => { if (window.confirm('Cancel this invitation?')) run(() => organizationApi.revokeInvitation(selected, revokeInvitationId)) }}>Cancel invitation</Button></div>
              </div>
            </>
          )}
        </Card>
      </div>
      {selected && <Card className="mt-6"><h2 className="text-xl font-semibold">Organization details</h2>{details.isLoading ? <p className="mt-3">Loading details…</p> : details.isError ? <p className="mt-3 text-red-600">Details are unavailable for this organization.</p> : <p className="mt-3 text-sm text-slate-600">{label(record(details.data).name, 'Organization')} · {label(record(details.data).type)} · {label(record(details.data).slug)}</p>}<div className="mt-4 flex flex-wrap gap-3"><Input value={updatedName} onChange={(event) => setUpdatedName(event.target.value)} placeholder="New organization name" /><Button disabled={!updatedName.trim()} onClick={() => run(() => organizationApi.update(selected, updatedName.trim()))}>Update name</Button></div><div className="mt-8"><h3 className="font-semibold">Transfer ownership</h3><p className="mt-2 text-sm text-slate-600">Requires a recent password confirmation and an eligible member ID.</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><Input value={recipientId} onChange={(event) => setRecipientId(event.target.value)} placeholder="Recipient user ID" /><Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /></div><Button className="mt-3" disabled={!recipientId || !password} onClick={() => { if (window.confirm('Start ownership transfer to this user?')) run(async () => { await authApi.reauthenticate(password); await organizationApi.transfer(selected, recipientId) }) }}>Start transfer</Button></div><div className="mt-8"><h3 className="font-semibold">Accept ownership transfer</h3><p className="mt-2 text-sm text-slate-600">Enter a transfer ID issued to your account.</p><div className="mt-3 flex flex-wrap gap-3"><Input value={transferId} onChange={(event) => setTransferId(event.target.value)} placeholder="Transfer ID" /><Button disabled={!transferId} onClick={() => run(() => organizationApi.acceptTransfer(selected, transferId))}>Accept transfer</Button></div></div></Card>}
      <Card className="mt-6">
        <h2 className="text-xl font-semibold">Accept an invitation</h2>
        <p className="mt-2 text-sm text-slate-600">
          Use the token delivered to your account.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Input
            value={invitationToken}
            onChange={(event) => setInvitationToken(event.target.value)}
            placeholder="Invitation token"
          />
          <Button
            disabled={!invitationToken.trim()}
            onClick={() =>
              run(() =>
                organizationApi.acceptInvitation(invitationToken.trim()),
              )
            }
          >
            Accept invitation
          </Button>
        </div>
      </Card>
    </>
  )
}
