import type { ReactNode } from 'react'
import { Loader2, RefreshCw, WifiOff } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { AccessDeniedPage } from '@/pages/AccessDeniedPage'
import type { UserRole } from '@/types/auth'

function SessionLoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
      <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <Loader2
          className="size-4 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>Verifying session...</span>
      </div>
    </div>
  )
}

interface SessionRecoveryScreenProps {
  message: string
  onRetry: () => void
  onSignOut: () => void
}

function SessionRecoveryScreen({
  message,
  onRetry,
  onSignOut,
}: SessionRecoveryScreenProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <Card className="w-full max-w-md border border-border shadow-xs ring-0">
        <CardHeader className="space-y-1 border-b border-border pb-4">
          <div className="flex items-center gap-2 text-foreground">
            <WifiOff className="size-4 text-muted-foreground" aria-hidden="true" />
            <CardTitle className="text-base font-semibold">
              Unable to restore session
            </CardTitle>
          </div>
          <CardDescription>{message}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 pt-4 sm:flex-row">
          <Button type="button" onClick={onRetry} className="gap-1.5">
            <RefreshCw className="size-4" aria-hidden="true" />
            <span>Retry connection</span>
          </Button>
          <Button type="button" variant="outline" onClick={onSignOut}>
            Sign in again
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export function RequireAuth() {
  const {
    isAuthenticated,
    isInitializing,
    sessionError,
    retrySessionRestore,
    logout,
  } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return <SessionLoadingScreen />
  }

  if (sessionError && !isAuthenticated) {
    return (
      <SessionRecoveryScreen
        message={sessionError}
        onRetry={retrySessionRestore}
        onSignOut={logout}
      />
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

interface RedirectLocationState {
  from?: {
    pathname?: string
  }
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return <SessionLoadingScreen />
  }

  if (isAuthenticated) {
    const state = location.state as RedirectLocationState | null
    const target =
      state?.from?.pathname && state.from.pathname !== '/login'
        ? state.from.pathname
        : '/'
    return <Navigate to={target} replace />
  }

  return <Outlet />
}

export interface RoleGuardProps {
  allowedRoles: readonly UserRole[]
  children: ReactNode
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user } = useAuth()

  if (!user || !allowedRoles.includes(user.role)) {
    return <AccessDeniedPage />
  }

  return <>{children}</>
}
