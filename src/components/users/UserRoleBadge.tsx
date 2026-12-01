import { cn } from 'cn'

import { Badge } from '@/components/ui/badge'
import type { UserRole } from '@/types/auth'

const ROLE_STYLES: Record<UserRole, { label: string; className: string }> = {
  ADMIN: {
    label: 'Admin',
    className: 'border-primary/40 bg-primary/10 text-primary',
  },
  TECHNICIAN: {
    label: 'Technician',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  AUDITOR: {
    label: 'Auditor',
    className: 'border-border bg-muted text-muted-foreground',
  },
}

export function UserRoleBadge({ role }: { role: UserRole }) {
  const config = ROLE_STYLES[role]
  return (
    <Badge variant="outline" className={cn('font-medium', config.className)}>
      {config.label}
    </Badge>
  )
}

export function UserActiveBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <Badge
      variant="outline"
      className="border-emerald-200 bg-emerald-50 font-medium text-emerald-700"
    >
      Active
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-destructive/30 bg-destructive/10 font-medium text-destructive"
    >
      Inactive
    </Badge>
  )
}
