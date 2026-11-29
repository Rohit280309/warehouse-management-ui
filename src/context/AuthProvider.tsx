import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { AuthContext } from '@/context/auth-context'
import {
  ApiError,
  refreshSessionAccessToken,
  setUnauthorizedHandler,
} from '@/services/apiClient'
import { authService } from '@/services/authService'
import {
  clearTokens,
  getRefreshToken,
  REFRESH_STORAGE_EVENT_KEY,
  setAccessToken,
  setTokens,
} from '@/services/tokenStorage'
import type { AuthUser, LoginCredentials, UserRole } from '@/types/auth'

export interface AuthProviderProps {
  children: ReactNode
}

function isAuthRejectionError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.status === 401 || error.status === 403)
  )
}

/**
 * Manages JWT session lifecycle, startup session restoration, and logout.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)
  const [isInitializing, setIsInitializing] = useState<boolean>(() =>
    Boolean(getRefreshToken())
  )

  const logout = useCallback(() => {
    clearTokens()
    setSessionError(null)
    setUser(null)
  }, [])

  const retrySessionRestore = useCallback(() => {
    if (!getRefreshToken()) {
      setSessionError(null)
      setIsInitializing(false)
      setUser(null)
      return
    }
    setSessionError(null)
    setIsInitializing(true)
    setRestoreAttempt((attempt) => attempt + 1)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === REFRESH_STORAGE_EVENT_KEY && !event.newValue) {
        setAccessToken(null)
        setSessionError(null)
        setUser(null)
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  useEffect(() => {
    const refresh = getRefreshToken()
    if (!refresh) {
      return
    }

    let cancelled = false

    async function restoreSession() {
      try {
        const refreshResult = await refreshSessionAccessToken()

        if (refreshResult.status === 'invalid') {
          if (!cancelled) {
            clearTokens()
            setSessionError(null)
            setUser(null)
          }
          return
        }

        if (refreshResult.status === 'transient_error') {
          if (!cancelled) {
            setSessionError(refreshResult.message)
          }
          return
        }

        const currentUser = await authService.getCurrentUser()
        if (!cancelled) {
          setSessionError(null)
          setUser(currentUser)
        }
      } catch (error) {
        if (cancelled) {
          return
        }

        if (isAuthRejectionError(error)) {
          clearTokens()
          setSessionError(null)
          setUser(null)
        } else {
          setSessionError(
            error instanceof ApiError
              ? error.message
              : 'Unable to reach the server to restore your session.'
          )
        }
      } finally {
        if (!cancelled) {
          setIsInitializing(false)
        }
      }
    }

    void restoreSession()

    return () => {
      cancelled = true
    }
  }, [restoreAttempt])

  const login = useCallback(async (credentials: LoginCredentials) => {
    const response = await authService.login(credentials)
    setTokens(response.access, response.refresh)

    try {
      const currentUser = await authService.getCurrentUser()
      setSessionError(null)
      setUser(currentUser)
      return currentUser
    } catch (error) {
      clearTokens()
      setSessionError(null)
      setUser(null)
      throw error
    }
  }, [])

  const hasRole = useCallback(
    (...roles: UserRole[]) => {
      if (!user) return false
      return roles.includes(user.role)
    },
    [user]
  )

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isInitializing,
      sessionError,
      login,
      logout,
      retrySessionRestore,
      hasRole,
    }),
    [
      user,
      isInitializing,
      sessionError,
      login,
      logout,
      retrySessionRestore,
      hasRole,
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
