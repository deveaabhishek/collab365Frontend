import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { CurrentUser } from '../api/endpoints'

export type AuthPhase = 'initializing' | 'authenticated' | 'anonymous' | 'mfa-required' | 'session-error' | 'signing-out'
type AuthState = { user: CurrentUser | null; phase: AuthPhase }
const initialState: AuthState = { user: null, phase: 'initializing' }
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(_state, action: PayloadAction<CurrentUser>): AuthState {
      return { user: action.payload, phase: 'authenticated' }
    },
    setSessionPhase(_state, action: PayloadAction<Exclude<AuthPhase, 'authenticated'>>): AuthState {
      return { user: null, phase: action.payload }
    },
    clearUser(): AuthState { return { user: null, phase: 'anonymous' } },
  },
})
export const { setUser, setSessionPhase, clearUser } = authSlice.actions
export default authSlice.reducer
