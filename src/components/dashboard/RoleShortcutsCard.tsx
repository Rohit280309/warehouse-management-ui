import {
  ArrowRight,
  Cpu,
  History,
  Package,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { UserRole } from '@/types/auth'
import type { AppRoutePath } from '@/types/navigation'

interface ShortcutLinkItem {
  label: string
  description: string
  to: AppRoutePath
  icon: LucideIcon
}

const ROLE_SHORTCUTS: Record<
  UserRole,
  { title: string; description: string; items: readonly ShortcutLinkItem[] }
> = {
  ADMIN: {
    title: 'Operations & Administration',
    description: 'Direct access to facility management and user controls.',
    items: [
      {
        label: 'Warehouse Topology',
        description: 'Inspect storage slots and occupancy status.',
        to: '/warehouse',
        icon: Warehouse,
      },
      {
        label: 'Pallet Operations',
        description: 'Manage load, unload, and inventory records.',
        to: '/pallets',
        icon: Package,
      },
      {
        label: 'Shuttle Control',
        description: 'Update shuttle operational status and battery.',
        to: '/shuttle',
        icon: Cpu,
      },
      {
        label: 'User Management',
        description: 'Configure operator accounts and roles.',
        to: '/users',
        icon: Users,
      },
    ],
  },
  TECHNICIAN: {
    title: 'Pallet Operations Shortcuts',
    description: 'Quick links for floor load, unload, and slot verification.',
    items: [
      {
        label: 'Pallet Load & Unload',
        description: 'Execute pallet transfers between A1 and storage slots.',
        to: '/pallets',
        icon: Package,
      },
      {
        label: 'Check Available Locations',
        description: 'View unoccupied storage locations before dispatch.',
        to: '/warehouse',
        icon: Warehouse,
      },
      {
        label: 'Shuttle Readiness',
        description: 'Review active shuttle status and battery level.',
        to: '/shuttle',
        icon: Cpu,
      },
      {
        label: 'Movement History',
        description: 'Review recent load and unload audit records.',
        to: '/movement-history',
        icon: History,
      },
    ],
  },
  AUDITOR: {
    title: 'Audit & Inspection Views',
    description: 'Read-only views for compliance and capacity verification.',
    items: [
      {
        label: 'Warehouse Capacity',
        description: 'Inspect occupied and available storage slots.',
        to: '/warehouse',
        icon: Warehouse,
      },
      {
        label: 'Pallet Inventory (Read-only)',
        description: 'Review stored pallet records and assignments.',
        to: '/pallets',
        icon: Package,
      },
      {
        label: 'Movement Audit Log (Read-only)',
        description: 'Trace pallet transfers and operator history.',
        to: '/movement-history',
        icon: History,
      },
    ],
  },
}

export interface RoleShortcutsCardProps {
  role: UserRole
  className?: string
}

export function RoleShortcutsCard({ role, className }: RoleShortcutsCardProps) {
  const config = ROLE_SHORTCUTS[role]

  return (
    <Card
      className={cn(
        'min-w-0 border border-border shadow-none ring-0',
        className
      )}
    >
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">{config.title}</CardTitle>
        <CardDescription>{config.description}</CardDescription>
      </CardHeader>

      <CardContent className="flex min-w-0 flex-col gap-2.5">
        {config.items.map((item) => {
          const Icon = item.icon

          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex w-full min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-foreground">
                    {item.label}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {item.description}
                  </div>
                </div>
              </div>
              <ArrowRight
                className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
                aria-hidden="true"
              />
            </Link>
          )
        })}
      </CardContent>
    </Card>
  )
}
