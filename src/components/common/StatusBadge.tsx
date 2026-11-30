import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  PowerOff,
  type LucideIcon,
} from 'lucide-react'
import { cn } from 'cn'

import { Badge } from '@/components/ui/badge'
import type { MovementOperation, ShuttleStatus } from '@/types/dashboard'

export type DomainStatus = ShuttleStatus | MovementOperation

interface StatusStyleConfig {
  label: string
  icon: LucideIcon
  className: string
}

const STATUS_MAP: Record<DomainStatus, StatusStyleConfig> = {
  IDLE: {
    label: 'Idle',
    icon: CheckCircle2,
    className:
      'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-50',
  },
  BUSY: {
    label: 'Busy',
    icon: Activity,
    className: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50',
  },
  OFFLINE: {
    label: 'Offline',
    icon: PowerOff,
    className:
      'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/10',
  },
  LOAD: {
    label: 'Load',
    icon: ArrowDownToLine,
    className: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-50',
  },
  UNLOAD: {
    label: 'Unload',
    icon: ArrowUpFromLine,
    className:
      'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-50',
  },
}

export interface StatusBadgeProps {
  status: DomainStatus
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_MAP[status]
  const Icon = config.icon

  return (
    <Badge
      variant="outline"
      className={cn('gap-1 font-medium', config.className, className)}
    >
      <Icon className="size-3" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  )
}
