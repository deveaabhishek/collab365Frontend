import { api, path, type ApiError } from '../../api/client'
import { tokens } from '../../api/token-manager'
import { apiConfig } from '../../config/env'

export type UserDirectoryFilters = {
  page?: number
  size?: number
  role?: string
  accountType?: string
  status?: string
  search?: string
  registeredFrom?: string
  registeredTo?: string
  verified?: 'true' | 'false'
  sort?: 'newest' | 'oldest' | 'name'
}

export type DirectoryUser = {
  id: string
  email: string
  displayName: string
  accountType: 'PUBLIC' | 'STAFF'
  status: string
  emailVerified: boolean
  roles: string[]
  createdAt: string
}

export type UserDirectory = {
  items: DirectoryUser[]
  page: number
  size: number
  total: number
  hasMore: boolean
}

export const userDirectoryService = {
  async getUsers({ page, size, role, accountType, status, search, registeredFrom, registeredTo, verified, sort }: UserDirectoryFilters = {}, signal?: AbortSignal): Promise<UserDirectory> {
    if (new URL(apiConfig.baseUrl).protocol !== 'https:') {
      throw new Error('The user directory requires an HTTPS API origin.')
    }
    if (!tokens.getAccess()) {
      const error: ApiError = Object.assign(new Error('Sign in to view the user directory.'), { status: 401 })
      throw error
    }

    const session = tokens.generation()
    const response = await api.get<{ data: UserDirectory }>(path('/admin/users'), {
      params: Object.fromEntries(Object.entries({ page, size, role, accountType, status, search, registeredFrom, registeredTo, verified, sort })
        .filter(([, value]) => value !== undefined)),
      signal,
    })
    if (tokens.generation() !== session || signal?.aborted) {
      throw new Error('The user directory request was canceled.')
    }

    const result = response.data?.data
    if (!result || !Array.isArray(result.items) || typeof result.total !== 'number') {
      throw new Error('The user directory response is invalid.')
    }
    return result
  },
}
