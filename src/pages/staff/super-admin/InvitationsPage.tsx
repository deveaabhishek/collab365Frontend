import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { Card } from '../../../components/ui'
import { invitationGroups, invitationTypes } from '../../../features/super-admin/invitation-catalog'

const summaries = ['Total', 'Pending', 'Accepted', 'Declined', 'Expired', 'Revoked']
const panel = '!border-[#392647] !bg-[#21142e] !p-5 text-white sm:!p-6'

export default function InvitationsPage() {
  const [selected, setSelected] = useState<keyof typeof invitationTypes>('ADMIN')
  const type = invitationTypes[selected]

  return (
    <div className="space-y-5 rounded-2xl bg-[#180f23] p-4 text-white sm:p-6">
      <div className="flex items-start gap-3 rounded-xl border border-[#392647] bg-[#2d1c3b] p-4">
        <LockKeyhole className="mt-0.5 shrink-0 text-[#c7acff]" size={20} aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold">Platform invitations unavailable</h2>
          <p id="invitation-unavailable" className="mt-1 text-sm leading-6 text-[#cbb9d8]">
            This workspace requires a platform invitation API. Existing organization invitations are limited to membership in a specific organization.
          </p>
        </div>
      </div>

      <section aria-labelledby="invitation-summary">
        <h2 id="invitation-summary" className="text-lg font-semibold">Invitation summary</h2>
        <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {summaries.map(label => (
            <div key={label} className="rounded-xl border border-[#392647] bg-[#21142e] px-4 py-3">
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="mt-1 text-sm text-[#cbb9d8]">Unavailable</dd>
            </div>
          ))}
        </dl>
      </section>

      <Card className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">Invite New User</h2>
          <button type="button" disabled aria-describedby="invitation-unavailable" className="rounded-lg border border-[#775790] bg-[#352047] px-4 py-2 text-sm font-semibold text-[#cbb9d8]">
            Send invitation
          </button>
        </div>
        <p className="mt-2 text-sm leading-6 text-[#cbb9d8]">
          Planned details include a contact name and email, an optional phone number and message, and expiry subject to backend policy.
        </p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="invitation-type" className="text-sm font-semibold">Review invitation types</label>
            <select
              id="invitation-type"
              value={selected}
              onChange={(event) => {
                const value = event.currentTarget.value
                if (Object.hasOwn(invitationTypes, value)) setSelected(value as keyof typeof invitationTypes)
              }}
              className="mt-2 block w-full rounded-lg border border-[#775790] bg-[#180f23] px-3 py-2 text-sm text-white [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7acff]"
            >
              {invitationGroups.map(group => (
                <optgroup key={group.label} label={group.label}>
                  {group.types.map(id => <option value={id} key={id}>{invitationTypes[id].label}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="rounded-xl border border-[#392647] bg-[#180f23] p-4" aria-live="polite">
            <h3 className="text-sm font-semibold">{type.label} details to confirm</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#cbb9d8]">
              {type.details.map(detail => <li key={detail}>{detail}</li>)}
            </ul>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className={panel}>
          <h2 className="text-lg font-semibold">All Invitations</h2>
          <p className="mt-1 text-sm leading-6 text-[#cbb9d8]">Invitation records and actions are unavailable.</p>
        </Card>
        <Card className={panel}>
          <h2 className="text-lg font-semibold">Invitation Analytics</h2>
          <p className="mt-1 text-sm leading-6 text-[#cbb9d8]">Analytics require an authorized invitation reporting API.</p>
        </Card>
      </div>
    </div>
  )
}
