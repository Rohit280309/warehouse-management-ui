import { Fragment } from 'react'
import { ChevronDown, LogOut, Menu, PanelLeft, Settings, User } from 'lucide-react'
import { cn } from 'cn'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import type {
  AppRoutePath,
  BreadcrumbSegment,
  ShellUser,
} from '@/types/navigation'

export interface HeaderProps {
  breadcrumbs: readonly BreadcrumbSegment[]
  user: ShellUser
  isSidebarCollapsed: boolean
  onToggleSidebar: () => void
  onOpenMobileNav: () => void
  onNavigate: (path: AppRoutePath) => void
  onLogout?: () => void
  className?: string
}

/**
 * Sticky top navigation bar with sidebar toggles, breadcrumbs, and user menu.
 */
export function Header({
  breadcrumbs,
  user,
  isSidebarCollapsed,
  onToggleSidebar,
  onOpenMobileNav,
  onNavigate,
  onLogout,
  className,
}: HeaderProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onToggleSidebar}
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden md:inline-flex"
        >
          <PanelLeft className="size-4" aria-hidden="true" />
        </Button>

        <Separator orientation="vertical" className="h-5" />

        <Breadcrumb className="min-w-0">
          <BreadcrumbList>
            {breadcrumbs.map((segment, index) => {
              const isLast = index === breadcrumbs.length - 1

              return (
                <Fragment key={`${segment.label}-${index}`}>
                  {index > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {isLast || !segment.path ? (
                      <BreadcrumbPage className="font-medium">
                        {segment.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink asChild>
                        <button
                          type="button"
                          onClick={() => onNavigate(segment.path!)}
                          className="cursor-pointer rounded-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {segment.label}
                        </button>
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </Fragment>
              )
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            data-testid="user-menu-trigger"
            className="h-9 gap-2 px-2 hover:bg-muted"
            aria-label="Open user menu"
          >
            <Avatar size="sm">
              <AvatarFallback className="bg-primary text-xs font-medium text-primary-foreground">
                {user.initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden text-left leading-tight sm:block">
              <div className="text-xs font-medium text-foreground">
                {user.name}
              </div>
              <div
                data-testid="header-user-role"
                className="text-[11px] text-muted-foreground"
              >
                {user.role}
              </div>
            </div>
            <ChevronDown
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-0.5">
              <span className="text-sm font-medium text-foreground">
                {user.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {user.email}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <User className="size-4" aria-hidden="true" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Settings className="size-4" aria-hidden="true" />
              <span>Preferences</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            data-testid="user-menu-logout"
            onClick={onLogout}
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span>Sign out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
