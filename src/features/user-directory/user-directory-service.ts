import { z } from 'zod'
import { api, type ApiError } from '../../api/client'
import { tokens } from '../../api/token-manager'
import type { UserRole } from '../../constants/roles'
import { directoryEndpoint, secureDirectoryOrigin } from './directory-api'

export type UserDirectoryFilters = {
  page?: number
  size?: number
  role?: UserRole
  accountType?: 'PUBLIC' | 'STAFF'
  status?: string
}

const accountSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  displayName: z.string().nullish(),
  accountType: z.string().min(1),
  status: z.string().min(1),
  emailVerified: z.boolean(),
  roles: z.array(z.string().min(1)),
  createdAt: z.iso.datetime({ offset: true }),
})

const responseSchema = z.object({
  data: z.object({
    items: z.array(accountSchema),
    page: z.number().int().positive(),
    size: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    hasMore: z.boolean(),
  }),
})

export type DirectoryUser = z.infer<typeof accountSchema>
export type UserDirectory = z.infer<typeof responseSchema>['data']

export const userDirectoryService = {
  async getUsers({ page, size, role, accountType, status }: UserDirectoryFilters = {}, signal?: AbortSignal): Promise<UserDirectory> {
    if (!secureDirectoryOrigin()) {
      throw new Error('The user directory requires an HTTPS API origin.')
    }
    if (!tokens.getAccess()) {
      const error: ApiError = Object.assign(new Error('Sign in to view the user directory.'), { status: 401 })
      throw error
    }

    const session = tokens.generation()
    const params = new URLSearchParams()
    if (page !== undefined) params.set('page', String(page))
    if (size !== undefined) params.set('size', String(size))
    if (role) params.set('role', role)
    if (accountType) params.set('accountType', accountType)
    if (status) params.set('status', status)
    const response = await api.get<unknown>(directoryEndpoint, { params, signal })
    if (tokens.generation() !== session || signal?.aborted) {
      throw new Error('The user directory request was canceled.')
    }

    const result = responseSchema.safeParse(response.data)
    if (!result.success) {
      throw new Error('The user directory response is invalid.')
    }
    return result.data.data
  },
}
