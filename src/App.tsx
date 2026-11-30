import { useMemo } from 'react'
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import {
  PublicOnlyRoute,
  RequireAuth,
  RoleGuard,
} from '@/components/auth/RouteGuards'
import { AppLayout } from '@/components/layout'
import { Toaster } from '@/components/ui/sonner'
import {
  getNavItemsForRole,
  isNavItemReadOnlyForRole,
  SIDEBAR_NAV_ITEMS,
  toShellUser,
} from '@/config/navigation'
import { AuthProvider } from '@/context/AuthProvider'
import { useAuth } from '@/hooks/useAuth'
import { DashboardPage } from '@/pages/DashboardPage'
import { LoginPage } from '@/pages/LoginPage'
import { ModulePlaceholderPage } from '@/pages/ModulePlaceholderPage'
import { MovementHistoryPage } from '@/pages/MovementHistoryPage'
import { PalletsPage } from '@/pages/PalletsPage'
import { ShuttlePage } from '@/pages/ShuttlePage'
import { WarehousePage } from '@/pages/WarehousePage'
import type { AppRoutePath, BreadcrumbSegment } from '@/types/navigation'

function normalizePath(pathname: string): string {
  return pathname !== '/' ? pathname.replace(/\/+$/, '') : '/'
}

function AuthenticatedShell() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const currentPath = normalizePath(location.pathname)

  const navItems = useMemo(
    () => (user ? getNavItemsForRole(user.role) : []),
    [user]
  )

  const matchedItem = useMemo(
    () => SIDEBAR_NAV_ITEMS.find((item) => item.path === currentPath),
    [currentPath]
  )

  const breadcrumbs = useMemo<BreadcrumbSegment[]>(() => {
    if (!matchedItem || matchedItem.path === '/') {
      return [{ label: 'Operations' }, { label: matchedItem?.label ?? 'Module' }]
    }

    const isAllowed = user ? matchedItem.allowedRoles.includes(user.role) : false
    return [
      { label: 'Operations', path: '/' },
      { label: isAllowed ? matchedItem.label : 'Access Denied' },
    ]
  }, [matchedItem, user])

  if (!user) {
    return null
  }

  const activePath: AppRoutePath = matchedItem?.path ?? '/'

  function handleNavigate(path: AppRoutePath) {
    navigate(path)
  }

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <AppLayout
      navItems={navItems}
      activePath={activePath}
      breadcrumbs={breadcrumbs}
      onNavigate={handleNavigate}
      user={toShellUser(user)}
      userRole={user.role}
      onLogout={handleLogout}
    >
      <Outlet />
    </AppLayout>
  )
}

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AuthenticatedShell />}>
          {SIDEBAR_NAV_ITEMS.map((item) => (
            <Route
              key={item.id}
              path={item.path}
              element={
                <RoleGuard allowedRoles={item.allowedRoles}>
                  {item.path === '/' ? (
                    <DashboardPage />
                  ) : item.path === '/warehouse' ? (
                    <WarehousePage />
                  ) : item.path === '/pallets' ? (
                    <PalletsPage />
                  ) : item.path === '/shuttle' ? (
                    <ShuttlePage />
                  ) : item.path === '/movement-history' ? (
                    <MovementHistoryPage />
                  ) : (
                    <ModulePlaceholderPage
                      navItem={item}
                      isReadOnly={
                        user ? isNavItemReadOnlyForRole(item, user.role) : false
                      }
                    />
                  )}
                </RoleGuard>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
