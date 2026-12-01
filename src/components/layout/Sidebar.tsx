import { Boxes, Eye, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { APP_NAME, APP_SUBTITLE, isNavItemReadOnlyForRole } from '@/config/navigation'
import type { UserRole } from '@/types/auth'
import type { AppRoutePath, NavItem } from '@/types/navigation'

export interface SidebarProps {
  items: readonly NavItem[]
  activePath: AppRoutePath
  onNavigate: (path: AppRoutePath) => void
  userRole?: UserRole
  collapsed?: boolean
  onToggleCollapse?: () => void
  className?: string
}

interface SidebarBrandProps {
  collapsed: boolean
}

function SidebarBrand({ collapsed }: SidebarBrandProps) {
  return (
    <div
      className={cn(
        'flex h-14 shrink-0 items-center border-b border-sidebar-border px-3',
        collapsed ? 'justify-center' : 'gap-2.5 px-4'
      )}
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Boxes className="size-4" aria-hidden="true" />
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-semibold tracking-tight text-foreground">
            {APP_NAME}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {APP_SUBTITLE}
          </div>
        </div>
      )}
    </div>
  )
}

interface SidebarNavListProps {
  items: readonly NavItem[]
  activePath: AppRoutePath
  onNavigate: (path: AppRoutePath) => void
  userRole?: UserRole
  collapsed: boolean
}

function SidebarNavList({
  items,
  activePath,
  onNavigate,
  userRole,
  collapsed,
}: SidebarNavListProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex-1 space-y-1 overflow-y-auto p-2"
    >
      {items.map((item) => {
        const Icon = item.icon
        const isActive = activePath === item.path
        const isReadOnly = userRole
          ? isNavItemReadOnlyForRole(item, userRole)
          : false

        const button = (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            data-testid={`sidebar-nav-${item.id}`}
            onClick={() => onNavigate(item.path)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined}
            className={cn(
              'h-9 w-full font-normal text-sidebar-foreground hover:bg-muted hover:text-foreground',
              collapsed ? 'justify-center px-0' : 'justify-start gap-2.5 px-3',
              isActive &&
                'bg-sidebar-accent font-medium text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {!collapsed && (
              <>
                <span className="truncate">{item.label}</span>
                {isReadOnly && (
                  <Eye
                    className="ml-auto size-3.5 shrink-0 text-muted-foreground"
                    aria-label="Read-only access"
                  />
                )}
              </>
            )}
          </Button>
        )

        if (!collapsed) {
          return button
        }

        return (
          <Tooltip key={item.id}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {isReadOnly ? `${item.label} (Read-only)` : item.label}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </nav>
  )
}

export interface SidebarNavContentProps {
  items: readonly NavItem[]
  activePath: AppRoutePath
  onNavigate: (path: AppRoutePath) => void
  userRole?: UserRole
  collapsed?: boolean
  onToggleCollapse?: () => void
  showCollapseToggle?: boolean
}

/**
 * Shared sidebar body rendered in both the desktop rail and mobile drawer.
 */
export function SidebarNavContent({
  items,
  activePath,
  onNavigate,
  userRole,
  collapsed = false,
  onToggleCollapse,
  showCollapseToggle = false,
}: SidebarNavContentProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <SidebarBrand collapsed={collapsed} />
      <SidebarNavList
        items={items}
        activePath={activePath}
        onNavigate={onNavigate}
        userRole={userRole}
        collapsed={collapsed}
      />
      {showCollapseToggle && onToggleCollapse && (
        <>
          <Separator className="bg-sidebar-border" />
          <div className="p-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'h-9 w-full font-normal text-muted-foreground hover:bg-muted hover:text-foreground',
                collapsed
                  ? 'justify-center px-0'
                  : 'justify-start gap-2.5 px-3'
              )}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <>
                  <PanelLeftClose
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Collapse sidebar</span>
                </>
              )}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Collapsible desktop navigation sidebar.
 */
export function Sidebar({
  items,
  activePath,
  onNavigate,
  userRole,
  collapsed = false,
  onToggleCollapse,
  className,
}: SidebarProps) {
  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        'hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:self-start',
        collapsed ? 'w-16' : 'w-60',
        className
      )}
    >
      <SidebarNavContent
        items={items}
        activePath={activePath}
        onNavigate={onNavigate}
        userRole={userRole}
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        showCollapseToggle
      />
    </aside>
  )
}
