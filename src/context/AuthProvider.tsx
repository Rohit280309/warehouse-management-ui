import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  clearInMemorySession,
  clearTokens,
  getRefreshToken,
  getSessionEpoch,
  REFRESH_STORAGE_EVENT_KEY,
  startAuthenticatedSession,
} from '@/services/tokenStorage'
import type { AuthUser, LoginCredentials, UserRole } from '@/types/auth'

export interface AuthProviderProps {
  children: ReactNode
}

function isInvalidSessionError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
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

  const isAuthenticatedRef = useRef(false)

  useEffect(() => {
    isAuthenticatedRef.current = user !== null
  }, [user])

  const logout = useCallback(() => {
    clearTokens()
    setSessionError(null)
    setIsInitializing(false)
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
      if (event.key !== REFRESH_STORAGE_EVENT_KEY) {
        return
      }

      if (!event.newValue) {
        clearInMemorySession()
        setSessionError(null)
        setIsInitializing(false)
        setUser(null)
        return
      }

      // If another tab signed in while this tab was logged out, restore session here too.
      if (!isAuthenticatedRef.current) {
        setSessionError(null)
        setIsInitializing(true)
        setRestoreAttempt((attempt) => attempt + 1)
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
    const startEpoch = getSessionEpoch()

    async function restoreSession() {
      try {
        const refreshResult = await refreshSessionAccessToken()

        if (cancelled || getSessionEpoch() !== startEpoch) {
          return
        }

        if (refreshResult.status === 'aborted') {
          return
        }

        if (refreshResult.status === 'invalid') {
          clearTokens()
          setSessionError(null)
          setUser(null)
          return
        }

        if (refreshResult.status === 'transient_error') {
          setSessionError(refreshResult.message)
          return
        }

        const currentUser = await authService.getCurrentUser()
        if (cancelled || getSessionEpoch() !== startEpoch) {
          return
        }

        setSessionError(null)
        setUser(currentUser)
      } catch (error) {
        if (cancelled || getSessionEpoch() !== startEpoch) {
          return
        }

        if (isInvalidSessionError(error)) {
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
        if (!cancelled && getSessionEpoch() === startEpoch) {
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
    const loginEpoch = startAuthenticatedSession(
      response.access,
      response.refresh
    )

    try {
      const currentUser = await authService.getCurrentUser()
      if (getSessionEpoch() !== loginEpoch) {
        throw new ApiError('Your session ended before sign-in completed.', 401)
      }
      setSessionError(null)
      setUser(currentUser)
      return currentUser
    } catch (error) {
      if (getSessionEpoch() === loginEpoch) {
        clearTokens()
        setSessionError(null)
        setUser(null)
      }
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
