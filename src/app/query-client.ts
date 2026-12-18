import { QueryClient } from '@tanstack/react-query'
import type { ApiError } from '../api/client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (attempt, error: ApiError) => attempt < 1 &&
        error.code !== 'SESSION_REFRESH_UNCERTAIN' && error.code !== 'ERR_CANCELED' &&
        (error.status === undefined || error.status >= 500),
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
})
