import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from 'cn'

import { Card, CardContent } from '@/components/ui/card'

export interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  badge?: ReactNode
  className?: string
}

/**
 * Reusable metric card for operational KPIs.
 */
export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('border border-border shadow-none ring-0', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {title}
            </p>
            <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {value}
            </div>
          </div>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-primary">
            <Icon className="size-4" aria-hidden="true" />
          </div>
        </div>

        {(subtitle || badge) && (
          <div className="mt-3 flex items-center justify-between gap-2">
            {subtitle ? (
              <p className="truncate text-xs text-muted-foreground">
                {subtitle}
              </p>
            ) : (
              <span />
            )}
            {badge}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
