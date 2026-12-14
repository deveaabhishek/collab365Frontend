import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { catalogApi, individualApi, influencerApi } from '../../api/endpoints'
import { useAuth } from '../../features/auth/useAuth'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { errorMessage, items, label, record } from '../../lib/data'
import type { ApiError } from '../../api/client'

function IndividualProfile() {
  const client = useQueryClient()
  const profile = useQuery({
    queryKey: ['individual-profile'],
    queryFn: individualApi.get,
    retry: false,
  })
  const [biography, setBiography] = useState('')
  const [saving, setSaving] = useState(false)
  const data = record(profile.data)
  const missing = profile.data === null || (profile.error as ApiError | null)?.status === 404
  async function save() {
    setSaving(true)
    try {
      await (missing
        ? individualApi.create(biography || null)
        : individualApi.update(biography || null))
      await client.invalidateQueries({ queryKey: ['individual-profile'] })
      toast.success('Profile saved')
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }
  return (
    <Card>
      <h2 className="text-xl font-semibold">Personal profile</h2>
      {profile.isLoading ? (
        <p className="mt-4">Loading…</p>
      ) : profile.isError && !missing ? (
        <p role="alert" className="mt-4 text-red-600">
          Could not load your profile. Try again later.
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-slate-500">Current biography</p>
          <p className="mt-1 whitespace-pre-wrap text-slate-700">
            {label(data.biography, 'No biography yet.')}
          </p>
          <label className="mt-6 block text-sm font-medium">
            New biography
            <textarea
              maxLength={3000}
              value={biography}
              onChange={(event) => setBiography(event.target.value)}
              className="mt-2 min-h-32 w-full rounded-xl border border-slate-300 p-3"
            />
          </label>
          <Button onClick={save} disabled={saving} className="mt-3">
            {missing ? 'Create profile' : 'Update biography'}
          </Button>
        </>
      )}
    </Card>
  )
}

function InfluencerProfile() {
  const client = useQueryClient()
  const profile = useQuery({
    queryKey: ['influencer-profile'],
    queryFn: influencerApi.get,
    retry: false,
  })
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.categories(),
  })
  const selectedCategories = useQuery({
    queryKey: ['influencer-categories'],
    queryFn: influencerApi.categories,
    enabled: profile.isSuccess,
  })
  const languages = useQuery({
    queryKey: ['influencer-languages'],
    queryFn: influencerApi.languages,
    enabled: profile.isSuccess,
  })
  const pricing = useQuery({
    queryKey: ['influencer-pricing'],
    queryFn: influencerApi.pricing,
    enabled: profile.isSuccess,
  })
  const availability = useQuery({
    queryKey: ['influencer-availability'],
    queryFn: influencerApi.availability,
    enabled: profile.isSuccess,
  })
  const portfolio = useQuery({
    queryKey: ['influencer-portfolio'],
    queryFn: influencerApi.portfolio,
    enabled: profile.isSuccess,
  })
  const [creatorName, setCreatorName] = useState('')
  const [bio, setBio] = useState('')
  const [headline, setHeadline] = useState('')
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE' | ''>('')
  const [availableForWork, setAvailableForWork] = useState<boolean | null>(null)
  const [categoryIds, setCategoryIds] = useState<string[] | null>(null)
  const [languageCodes, setLanguageCodes] = useState('')
  const [priceTitle, setPriceTitle] = useState('')
  const [priceMinor, setPriceMinor] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [portfolioTitle, setPortfolioTitle] = useState('')
  const [contentUrl, setContentUrl] = useState('')
  const [portfolioPublic, setPortfolioPublic] = useState(false)
  const [editId, setEditId] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPublic, setEditPublic] = useState(false)
  const data = record(profile.data)
  const currentCategoryIds = items(selectedCategories.data)
    .map((item) => label(item.id ?? item.categoryId, ''))
    .filter(Boolean)
  async function run(action: () => Promise<unknown>, key?: string) {
    try {
      await action()
      if (key) await client.invalidateQueries({ queryKey: [key] })
      toast.success('Saved')
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }
  if (profile.isLoading) return <p>Loading profile…</p>
  if (profile.isError && (profile.error as ApiError).status !== 404)
    return <Card>Could not load your creator profile. Try again later.</Card>
  if (profile.isError || profile.data === null)
    return (
      <Card>
        <h2 className="text-xl font-semibold">Create your creator profile</h2>
        <p className="mt-2 text-slate-600">
          A profile is needed before you can manage your portfolio and services.
        </p>
        <label className="mt-5 block text-sm font-medium">
          Creator name
          <Input
            value={creatorName}
            onChange={(event) => setCreatorName(event.target.value)}
          />
        </label>
        <Button
          className="mt-4"
          disabled={!creatorName.trim()}
          onClick={() =>
            run(
              () => influencerApi.create(creatorName.trim()),
              'influencer-profile',
            )
          }
        >
          Create profile
        </Button>
      </Card>
    )
  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-semibold">Creator profile</h2>
        <p className="mt-2 text-slate-600">
          {label(data.creatorName)} ·{' '}
          {label(data.profileVisibility, 'Visibility unknown')}
        </p>
        <div className="mt-5 grid gap-4">
          <label className="text-sm font-medium">
            Headline
            <Input
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              placeholder={label(data.headline, 'Your headline')}
            />
          </label>
          <label className="text-sm font-medium">
            Biography
            <textarea
              maxLength={3000}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder={label(data.bio, 'Tell people about your work')}
              className="mt-1 min-h-28 w-full rounded-xl border border-slate-300 p-3"
            />
          </label>
          <div className="flex flex-wrap gap-4">
            <label className="text-sm">
              Visibility{' '}
              <select
                className="rounded-lg border p-2"
                value={visibility || (data.profileVisibility === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE')}
                onChange={(event) =>
                  setVisibility(event.target.value as 'PUBLIC' | 'PRIVATE')
                }
              >
                <option>PRIVATE</option>
                <option>PUBLIC</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={availableForWork ?? data.availableForWork === true}
                onChange={(event) => setAvailableForWork(event.target.checked)}
              />{' '}
              Available for work
            </label>
          </div>
        </div>
        <Button
          className="mt-4"
          onClick={() =>
            run(
              () =>
                influencerApi.update({
                  ...(headline ? { headline } : {}),
                  ...(bio ? { bio } : {}),
                  ...(availableForWork === null ? {} : { availableForWork }),
                  ...(visibility ? { profileVisibility: visibility } : {}),
                }),
              'influencer-profile',
            )
          }
        >
          Save profile
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Categories</h2>
        <p className="mt-2 text-sm text-slate-600">
          Current:{' '}
          {items(selectedCategories.data)
            .map((item) => label(item.name ?? item.title))
            .join(', ') || 'None selected'}
        </p>
        {categories.isLoading ? (
          <p>Loading categories…</p>
        ) : (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {items(categories.data).map((item) => {
              const id = label(item.id, '')
              return (
                <label key={id} className="flex gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={(categoryIds ?? currentCategoryIds).includes(id)}
                    onChange={(event) =>
                      setCategoryIds(
                        event.target.checked
                          ? [...(categoryIds ?? currentCategoryIds), id]
                          : (categoryIds ?? currentCategoryIds).filter((value) => value !== id),
                      )
                    }
                  />
                  {label(item.name ?? item.title)}
                </label>
              )
            })}
          </div>
        )}
        <Button
          className="mt-4"
          onClick={() =>
            run(
              () => influencerApi.setCategories(categoryIds ?? currentCategoryIds),
              'influencer-categories',
            )
          }
        >
          Save categories
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Languages</h2>
        <p className="mt-2 text-sm text-slate-600">
          Current:{' '}
          {items(languages.data)
            .map((item) => label(item.code ?? item.languageCode))
            .join(', ') || 'None listed'}
        </p>
        <label className="mt-4 block text-sm">
          Language codes, separated by commas
          <Input
            value={languageCodes}
            onChange={(event) => setLanguageCodes(event.target.value)}
            placeholder="en, hi"
          />
        </label>
        <Button
          className="mt-4"
          onClick={() =>
            run(
              () =>
                influencerApi.setLanguages([
                  ...new Set(
                    languageCodes
                      .split(',')
                      .map((code) => code.trim())
                      .filter(Boolean),
                  ),
                ]),
              'influencer-languages',
            )
          }
        >
          Save languages
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Pricing</h2>
        <p className="mt-2 text-sm text-slate-600">
          {items(pricing.data).length
            ? `${items(pricing.data).length} service price(s) listed`
            : 'No service prices listed'}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Input
            value={priceTitle}
            onChange={(event) => setPriceTitle(event.target.value)}
            placeholder="Service title"
          />
          <Input
            value={priceMinor}
            onChange={(event) => setPriceMinor(event.target.value)}
            inputMode="numeric"
            placeholder="Price in minor units"
          />
          <Input
            value={currency}
            onChange={(event) => setCurrency(event.target.value.toUpperCase())}
            placeholder="Currency"
          />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Enter an integer amount in minor currency units, such as paise.
        </p>
        <Button
          className="mt-4"
          disabled={!priceTitle || !/^\d+$/.test(priceMinor)}
          onClick={() =>
            run(
              () =>
                influencerApi.setPricing({
                  title: priceTitle,
                  priceMinor,
                  currency,
                }),
              'influencer-pricing',
            )
          }
        >
          Add service price
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Availability</h2>
        <p className="mt-2 text-sm text-slate-600">
          {items(availability.data).length
            ? `${items(availability.data).length} availability slot(s)`
            : 'No availability slots listed'}
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            Starts
            <Input
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
            />
          </label>
          <label className="text-sm">
            Ends
            <Input
              type="datetime-local"
              value={endAt}
              onChange={(event) => setEndAt(event.target.value)}
            />
          </label>
        </div>
        <Button
          className="mt-4"
          disabled={!startAt || !endAt}
          onClick={() =>
            run(
              () =>
                influencerApi.setAvailability({
                  startAt: new Date(startAt).toISOString(),
                  endAt: new Date(endAt).toISOString(),
                  available: true,
                }),
              'influencer-availability',
            )
          }
        >
          Add available time
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Portfolio</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input
            value={portfolioTitle}
            onChange={(event) => setPortfolioTitle(event.target.value)}
            placeholder="Work title"
          />
          <Input
            value={contentUrl}
            onChange={(event) => setContentUrl(event.target.value)}
            placeholder="https://example.com/work"
          />
        </div>
        <label className="mt-3 flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={portfolioPublic}
            onChange={(event) => setPortfolioPublic(event.target.checked)}
          />{' '}
          Show publicly
        </label>
        <Button
          className="mt-4"
          disabled={!portfolioTitle || !/^https:\/\//.test(contentUrl)}
          onClick={() =>
            run(
              () =>
                influencerApi.addPortfolio({
                  title: portfolioTitle,
                  contentUrl,
                  public: portfolioPublic,
                }),
              'influencer-portfolio',
            )
          }
        >
          Add work
        </Button>
        <div className="mt-5 space-y-2">
          {items(portfolio.data).map((item, index) => (
            <div
              key={label(item.id, String(index))}
              className="flex items-center justify-between rounded-xl border p-3"
            >
              <span>{label(item.title)}</span>
              <div className="flex gap-2"><Button className="px-3 py-1 text-sm" onClick={() => { if (typeof item.id === 'string') { setEditId(item.id); setEditTitle(label(item.title, '')); setEditDescription(label(item.description, '')); setEditPublic(item.public === true) } }}>Edit</Button><Button className="bg-red-600 px-3 py-1 text-sm hover:bg-red-500" onClick={() => { if (typeof item.id === 'string' && window.confirm('Delete this portfolio item?')) run(() => influencerApi.deletePortfolio(item.id as string), 'influencer-portfolio') }}>Delete</Button></div>
            </div>
          ))}
        </div>
        {editId && <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4"><h3 className="font-semibold">Edit portfolio item</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><Input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} placeholder="Title" /><Input value={editDescription} onChange={(event) => setEditDescription(event.target.value)} placeholder="Description" /></div><label className="mt-3 flex gap-2 text-sm"><input type="checkbox" checked={editPublic} onChange={(event) => setEditPublic(event.target.checked)} /> Show publicly</label><div className="mt-3 flex gap-3"><Button disabled={!editTitle.trim()} onClick={() => { run(() => influencerApi.editPortfolio(editId, { title: editTitle.trim(), description: editDescription, public: editPublic }), 'influencer-portfolio'); setEditId('') }}>Save changes</Button><button type="button" onClick={() => setEditId('')} className="text-sm text-slate-600">Cancel</button></div></div>}
      </Card>
    </div>
  )
}

export default function ProfilePage() {
  const { user } = useAuth()
  return (
    <>
      <PageTitle
        title="Profile"
        description="Manage the information associated with your active role."
      />
      {user?.activeRole === 'INFLUENCER' ? (
        <InfluencerProfile />
      ) : user?.activeRole === 'INDIVIDUAL' ? (
        <IndividualProfile />
      ) : null}
    </>
  )
}
