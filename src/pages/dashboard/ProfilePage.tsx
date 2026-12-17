import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { catalogApi, individualApi, influencerApi } from '../../api/endpoints'
import { useAuth } from '../../features/auth/useAuth'
import { Button, Card, Input, PageTitle } from '../../components/ui'
import { collection, errorMessage, items, label, record } from '../../lib/data'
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
      await client.invalidateQueries({ queryKey: ['dashboard', 'INDIVIDUAL'] })
      await client.invalidateQueries({ queryKey: ['onboarding-progress'] })
      await client.invalidateQueries({ queryKey: ['onboarding-role', 'INDIVIDUAL'] })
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
          {missing && <p className="mt-3 text-sm text-slate-600">Your profile has not been created yet.</p>}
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
  const hasCreatorProfile = profile.isSuccess && profile.data !== null
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.categories(),
  })
  const selectedCategories = useQuery({
    queryKey: ['influencer-categories'],
    queryFn: influencerApi.categories,
    enabled: hasCreatorProfile,
  })
  const languages = useQuery({
    queryKey: ['influencer-languages'],
    queryFn: influencerApi.languages,
    enabled: hasCreatorProfile,
  })
  const pricing = useQuery({
    queryKey: ['influencer-pricing'],
    queryFn: influencerApi.pricing,
    enabled: hasCreatorProfile,
  })
  const availability = useQuery({
    queryKey: ['influencer-availability'],
    queryFn: influencerApi.availability,
    enabled: hasCreatorProfile,
  })
  const portfolio = useQuery({
    queryKey: ['influencer-portfolio'],
    queryFn: influencerApi.portfolio,
    enabled: hasCreatorProfile,
  })
  const [creatorName, setCreatorName] = useState('')
  const [bio, setBio] = useState<string | null>(null)
  const [headline, setHeadline] = useState<string | null>(null)
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE' | ''>('')
  const [availableForWork, setAvailableForWork] = useState<boolean | null>(null)
  const [categoryIds, setCategoryIds] = useState<string[] | null>(null)
  const [languageCodes, setLanguageCodes] = useState('')
  const [priceTitle, setPriceTitle] = useState('')
  const [priceMinor, setPriceMinor] = useState('')
  const [startAt, setStartAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [portfolioTitle, setPortfolioTitle] = useState('')
  const [contentUrl, setContentUrl] = useState('')
  const [portfolioPublic, setPortfolioPublic] = useState(false)
  const [editId, setEditId] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPublic, setEditPublic] = useState(false)
  const [savingEdit, setSavingEdit] = useState(false)
  const data = record(profile.data)
  const currentCategoryIds = collection(selectedCategories.data)
    .map(item => label(typeof item === 'string' ? item : record(item).categoryId ?? record(item).id, ''))
    .filter(Boolean)
  async function run(action: () => Promise<unknown>, key?: string) {
    try {
      await action()
      if (key) await client.invalidateQueries({ queryKey: [key] })
      if (key === 'influencer-profile' || key === 'influencer-portfolio') {
        await client.invalidateQueries({ queryKey: ['dashboard', 'INFLUENCER'] })
        await client.invalidateQueries({ queryKey: ['public-influencer'] })
        await client.invalidateQueries({ queryKey: ['public-portfolio'] })
      }
      if (key === 'influencer-profile') {
        await client.invalidateQueries({ queryKey: ['onboarding-progress'] })
        await client.invalidateQueries({ queryKey: ['onboarding-role', 'INFLUENCER'] })
      }
      toast.success('Saved')
      return true
    } catch (error) {
      toast.error(errorMessage(error))
      return false
    }
  }
  async function savePortfolioEdit() {
    setSavingEdit(true)
    try {
      const saved = await run(() => influencerApi.editPortfolio(editId, {
        title: editTitle.trim(), description: editDescription, public: editPublic,
      }), 'influencer-portfolio')
      if (saved) setEditId('')
    } finally {
      setSavingEdit(false)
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
            minLength={2}
            maxLength={160}
            onChange={(event) => setCreatorName(event.target.value)}
          />
        </label>
        <Button
          className="mt-4"
          disabled={creatorName.trim().length < 2}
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
              value={headline ?? label(data.headline, '')}
              onChange={(event) => setHeadline(event.target.value)}
              placeholder="Your headline"
            />
          </label>
          <label className="text-sm font-medium">
            Biography
            <textarea
              maxLength={5000}
              value={bio ?? label(data.bio, '')}
              onChange={(event) => setBio(event.target.value)}
              placeholder="Tell people about your work"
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
                  ...(headline === null ? {} : { headline: headline.trim() || null }),
                  ...(bio === null ? {} : { bio: bio.trim() || null }),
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
          {selectedCategories.isLoading ? 'Loading selected categories…'
            : selectedCategories.isError ? 'Selected categories unavailable'
            : currentCategoryIds.length ? `${currentCategoryIds.length} selected` : 'None selected'}
        </p>
        {categories.isError ? (
          <p role="alert" className="text-sm text-red-600">The category catalogue is unavailable.</p>
        ) : categories.isLoading ? (
          <p>Loading categories…</p>
        ) : !items(categories.data).length ? (
          <p className="text-sm text-slate-600">No categories are available yet.</p>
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
          disabled={!selectedCategories.isSuccess || !categories.isSuccess || !items(categories.data).length || categoryIds === null || categoryIds.length > 20}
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
          {languages.isLoading ? 'Loading languages…' : languages.isError ? 'Languages unavailable'
            : collection(languages.data)
            .map(item => label(typeof item === 'string' ? item : record(item).code ?? record(item).languageCode))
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
          {pricing.isLoading ? 'Loading prices…' : pricing.isError ? 'Prices unavailable' : items(pricing.data).length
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
          <Input value="INR" readOnly aria-label="Currency" />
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
                  currency: 'INR',
                }),
              'influencer-pricing',
            )
          }
        >
          Save service price
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Availability</h2>
        <p className="mt-2 text-sm text-slate-600">
          {availability.isLoading ? 'Loading availability…' : availability.isError ? 'Availability unavailable' : items(availability.data).length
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
          disabled={!startAt || !endAt || new Date(endAt).getTime() <= new Date(startAt).getTime()}
          onClick={() =>
            run(
              () => {
                const start = new Date(startAt)
                if (start.getTime() <= Date.now()) throw new Error('Choose a start time in the future.')
                return influencerApi.setAvailability({
                  startAt: start.toISOString(),
                  endAt: new Date(endAt).toISOString(),
                  available: true,
                })
              },
              'influencer-availability',
            )
          }
        >
          Save availability
        </Button>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold">Portfolio</h2>
        <p className="mt-2 text-sm text-slate-600">Add work with an HTTPS link. File uploads are unavailable on EC2.</p>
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
          {portfolio.isLoading && <p className="text-sm text-slate-600">Loading portfolio…</p>}
          {portfolio.isError && <p role="alert" className="text-sm text-red-600">Portfolio items could not be loaded.</p>}
          {portfolio.isSuccess && !items(portfolio.data).length && <p className="text-sm text-slate-600">No portfolio items yet.</p>}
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
        {editId && (
          <fieldset disabled={savingEdit} className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4">
            <legend className="font-semibold">Edit portfolio item</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} placeholder="Title" />
              <Input value={editDescription} onChange={(event) => setEditDescription(event.target.value)} placeholder="Description" />
            </div>
            <label className="mt-3 flex gap-2 text-sm">
              <input type="checkbox" checked={editPublic} onChange={(event) => setEditPublic(event.target.checked)} /> Show publicly
            </label>
            <div className="mt-3 flex gap-3">
              <Button disabled={!editTitle.trim()} onClick={savePortfolioEdit}>Save changes</Button>
              <button type="button" onClick={() => setEditId('')} className="text-sm text-slate-600">Cancel</button>
            </div>
          </fieldset>
        )}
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
