import { createContext } from 'react'

import type { AuthUser, LoginCredentials, UserRole } from '@/types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isInitializing: boolean
  sessionError: string | null
  login: (credentials: LoginCredentials) => Promise<AuthUser>
  logout: () => void
  retrySessionRestore: () => void
  hasRole: (...roles: UserRole[]) => boolean
}

export const AuthContext = createContext<AuthContextValue | null>(null)
