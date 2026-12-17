import { api, path, type ApiError } from '../../api/client'
import { tokens } from '../../api/token-manager'
import { apiConfig } from '../../config/env'

export type UserDirectoryFilters = {
  page?: number
  size?: number
  role?: string
  accountType?: string
  status?: string
}

export const userDirectoryService = {
  async getUsers({ page, size, role, accountType, status }: UserDirectoryFilters = {}, signal?: AbortSignal): Promise<unknown> {
    if (new URL(apiConfig.baseUrl).protocol !== 'https:') {
      throw new Error('The user directory requires an HTTPS API origin.')
    }
    if (!tokens.getAccess()) {
      const error: ApiError = Object.assign(new Error('Sign in to view the user directory.'), { status: 401 })
      throw error
    }

    const session = tokens.generation()
    const response = await api.get<unknown>(path('/admin/users'), {
      params: { page, size, role, accountType, status },
      signal,
    })
    if (tokens.generation() !== session || signal?.aborted) {
      throw new Error('The user directory request was canceled.')
    }

    // Keep the payload opaque until the deployed contract has been verified.
    return response.data
  },
}
