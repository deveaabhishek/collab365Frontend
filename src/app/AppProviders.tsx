import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { store } from '../store'
import { queryClient } from './query-client'

export function AppProviders({ children }: { children: ReactNode }) {
  return <Provider store={store}><QueryClientProvider client={queryClient}><BrowserRouter useTransitions={false}>{children}<Toaster richColors position="top-right" /></BrowserRouter></QueryClientProvider></Provider>
}
