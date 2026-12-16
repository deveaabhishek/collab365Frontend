import { PUBLIC_ROLES } from '../../constants/roles'
import type { liveStaffApi } from '../workspace/workspace'
import { previewRoles, type PreviewRole } from './preview-roles'

type StaffApi = typeof liveStaffApi
type Preference = Parameters<StaffApi['notificationsApi']['setPreference']>[0]

const categories = [
  { id: '6c8e4684-1b15-41e2-9349-000000000002', name: 'Design & creative', description: 'Art direction, illustration, and visual storytelling.' },
  { id: '6c8e4684-1b15-41e2-9349-000000000003', name: 'Lifestyle', description: 'Everyday routines and personal style.' },
  { id: '6c8e4684-1b15-41e2-9349-000000000004', name: 'Travel', description: 'Destination guides and local discoveries.' },
  { id: '6c8e4684-1b15-41e2-9349-000000000005', name: 'Food & drink', description: 'Recipes, restaurants, and stories from the kitchen.' },
]

function find<T extends { id: string }>(rows: T[], id: string) {
  const item = rows.find((row) => row.id === id)
  if (!item) throw new Error('This sample record is unavailable.')
  return item
}

async function liveOnly(): Promise<never> {
  throw new Error('This action requires a live staff session.')
}

export function createPreviewApi(role: PreviewRole) {
  const user = {
    id: '6c8e4684-1b15-41e2-9349-000000000008',
    displayName: `Sample ${previewRoles[role].label}`,
    email: 'staff@example.test',
    activeRole: role,
    roles: [role],
  }
  const session = {
    id: '6c8e4684-1b15-41e2-9349-000000000016',
    deviceName: 'Sample browser session',
    activeRole: role,
    createdAt: new Date().toISOString(),
  }
  let notifications: { id: string; title: string; message: string; readAt: string | null }[] = [
    { id: '6c8e4684-1b15-41e2-9349-000000000013', title: 'Welcome to your staff workspace', message: 'Review the dashboard and your account settings.', readAt: null },
    { id: '6c8e4684-1b15-41e2-9349-000000000014', title: 'Account settings available', message: 'Review your sample session and role details.', readAt: null },
  ]
  let preferences: Preference[] = [
    { category: 'SECURITY', channel: 'IN_APP', enabled: true },
    { category: 'TRANSACTIONAL', channel: 'IN_APP', enabled: true },
  ]
  const health = async () => ({ status: 'ok', sample: true })
  const api: StaffApi = {
    catalogApi: {
      categories: async (page = 1) => page === 1 ? categories : [],
      category: async (id) => find(categories, id),
      roles: async () => PUBLIC_ROLES.map((code) => ({ code })),
    },
    healthApi: { health, live: health, ready: health },
    rolesApi: {
      mine: async () => [role],
      active: async () => ({ role }),
    },
    sessionsApi: {
      list: async () => [session],
      current: async () => session,
      detail: async (id) => find([session], id),
      revoke: liveOnly,
      revokeOthers: liveOnly,
      revokeAll: liveOnly,
    },
    notificationsApi: {
      list: async (page = 1) => notifications.slice((page - 1) * 20, page * 20),
      unreadCount: async () => ({ count: notifications.filter((item) => !item.readAt).length }),
      get: async (id) => find(notifications, id),
      read: async (id) => {
        find(notifications, id)
        notifications = notifications.map((item) => item.id === id && !item.readAt
          ? { ...item, readAt: new Date().toISOString() } : item)
      },
      readAll: async () => {
        const now = new Date().toISOString()
        notifications = notifications.map((item) => ({ ...item, readAt: item.readAt ?? now }))
      },
      preferences: async () => preferences,
      setPreference: async (preference) => {
        if (preference.category === 'SECURITY' && !preference.enabled) throw new Error('Security notifications are required.')
        preferences = [
          ...preferences.filter((item) => item.category !== preference.category || item.channel !== preference.channel),
          preference,
        ]
      },
    },
    privacyApi: {
      preferences: async () => ({ analytics: false }),
      consents: async () => [{ purpose: 'MARKETING', granted: false }],
    },
    authApi: {
      reauthenticate: liveOnly,
      recoveryApprove: liveOnly,
      mfaStatus: async () => ({ status: 'Sample enrolled' }),
      factorReplace: liveOnly,
    },
  }
  return { api, user }
}
