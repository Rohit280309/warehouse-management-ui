import { type ReactNode, useCallback, useState } from 'react'

import { Header } from '@/components/layout/Header'
import { Sidebar, SidebarNavContent } from '@/components/layout/Sidebar'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SIDEBAR_NAV_ITEMS } from '@/config/navigation'
import type { UserRole } from '@/types/auth'
import type {
  AppRoutePath,
  BreadcrumbSegment,
  NavItem,
  ShellUser,
} from '@/types/navigation'

export interface AppLayoutProps {
  navItems?: readonly NavItem[]
  activePath: AppRoutePath
  breadcrumbs: readonly BreadcrumbSegment[]
  onNavigate: (path: AppRoutePath) => void
  user: ShellUser
  userRole?: UserRole
  onLogout?: () => void
  children: ReactNode
}

/**
 * Primary application shell composing the collapsible sidebar, mobile drawer,
 * top navigation header, and main content workspace.
 */
export function AppLayout({
  navItems = SIDEBAR_NAV_ITEMS,
  activePath,
  breadcrumbs,
  onNavigate,
  user,
  userRole,
  onLogout,
  children,
}: AppLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)

  const handleToggleSidebar = useCallback(() => {
    setIsSidebarCollapsed((prev) => !prev)
  }, [])

  const handleMobileNavigate = useCallback(
    (path: AppRoutePath) => {
      onNavigate(path)
      setIsMobileNavOpen(false)
    },
    [onNavigate]
  )

  return (
    <TooltipProvider>
      <div className="flex min-h-screen bg-background text-foreground">
        <Sidebar
          items={navItems}
          activePath={activePath}
          onNavigate={onNavigate}
          userRole={userRole}
          collapsed={isSidebarCollapsed}
          onToggleCollapse={handleToggleSidebar}
        />

        <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
          <SheetContent
            side="left"
            className="w-64 p-0 sm:max-w-64"
          >
            <SheetTitle className="sr-only">Navigation menu</SheetTitle>
            <SheetDescription className="sr-only">
              Select a warehouse operations module.
            </SheetDescription>
            <SidebarNavContent
              items={navItems}
              activePath={activePath}
              onNavigate={handleMobileNavigate}
              userRole={userRole}
            />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            breadcrumbs={breadcrumbs}
            user={user}
            isSidebarCollapsed={isSidebarCollapsed}
            onToggleSidebar={handleToggleSidebar}
            onOpenMobileNav={() => setIsMobileNavOpen(true)}
            onNavigate={onNavigate}
            onLogout={onLogout}
          />

          <main className="flex-1 p-4 sm:p-6">
            <div className="mx-auto w-full max-w-7xl space-y-6">{children}</div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
