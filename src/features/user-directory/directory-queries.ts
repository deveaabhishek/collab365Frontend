import { queryOptions, type QueryClient } from '@tanstack/react-query'
import type { ApiError } from '../../api/client'
import type { CurrentUser } from '../../api/endpoints'
import { tokens } from '../../api/token-manager'
import { PUBLIC_ROLES } from '../../constants/roles'
import { isDirectoryStaff } from './directory-categories'
import { directoryEndpoint, secureDirectoryOrigin } from './directory-api'
import type { UserDirectoryFilters } from './user-directory-service'

export const directoryPageSize = 20
const directoryKey = [directoryEndpoint] as const
const prefetchControllers = new WeakMap<QueryClient, AbortController>()

export function userDirectoryOptions(user: CurrentUser | null, filters: UserDirectoryFilters = {}) {
  const generation = tokens.generation()
  const params = { page: 1, size: directoryPageSize, ...filters }
  return queryOptions({
    queryKey: [...directoryKey, generation, user?.id ?? null, user?.activeRole ?? null, params] as const,
    queryFn: async ({ signal }) => {
      const { userDirectoryService } = await import('./user-directory-service')
      if (signal.aborted || tokens.generation() !== generation) throw new Error('The user directory request was canceled.')
      return userDirectoryService.getUsers(params, signal)
    },
    enabled: secureDirectoryOrigin() && isDirectoryStaff(user?.activeRole) && Boolean(tokens.getAccess()),
    staleTime: 45_000,
    gcTime: 180_000,
    retry: false,
  })
}

export function cancelUserDirectoryRequests(client: QueryClient) {
  prefetchControllers.get(client)?.abort()
  prefetchControllers.delete(client)
  void client.cancelQueries({ queryKey: directoryKey })
}

export function scheduleUserDirectoryPrefetch(client: QueryClient, user: CurrentUser) {
  const firstPage = userDirectoryOptions(user)
  if (!firstPage.enabled) return

  const controller = new AbortController()
  prefetchControllers.get(client)?.abort()
  prefetchControllers.set(client, controller)
  const generation = tokens.generation()
  const active = () => !controller.signal.aborted && generation === tokens.generation()

  async function warmCategories() {
    const roles = user.activeRole === 'SUPER_ADMIN'
      ? [...PUBLIC_ROLES, 'ADMIN', 'TEAM_MANAGER', 'TEAM_MEMBER'] as const
      : PUBLIC_ROLES
    for (let index = 0; index < roles.length && active(); index += 2) {
      await Promise.all(roles.slice(index, index + 2).map(async role => {
        try {
          await client.fetchQuery(userDirectoryOptions(user, { role }))
        } catch (error) {
          const status = (error as ApiError).status
          if (status === 401 || status === 429) controller.abort()
        }
      }))
    }
  }

  const initialTimer = window.setTimeout(async () => {
    if (!active()) return
    try {
      await client.fetchQuery(firstPage)
    } catch {
      return
    }
    if (!active()) return
    // Give the dashboard and any visible directory request priority.
    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(() => void warmCategories(), { timeout: 1000 })
      controller.signal.addEventListener('abort', () => window.cancelIdleCallback(idle), { once: true })
    } else {
      const timer = window.setTimeout(() => void warmCategories(), 100)
      controller.signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
    }
  }, 0)
  controller.signal.addEventListener('abort', () => window.clearTimeout(initialTimer), { once: true })
}
