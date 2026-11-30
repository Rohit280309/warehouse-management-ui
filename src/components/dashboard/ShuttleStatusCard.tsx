import {
  ArrowRight,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  Cpu,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatDateTime } from '@/lib/formatters'
import type { ShuttleSummary } from '@/types/dashboard'

export interface ShuttleStatusCardProps {
  shuttles: readonly ShuttleSummary[]
  isReadOnly?: boolean
  className?: string
}

function getBatteryIcon(percentage: number) {
  if (percentage >= 80) return BatteryFull
  if (percentage >= 40) return BatteryMedium
  if (percentage >= 20) return BatteryLow
  return BatteryWarning
}

function getBatteryTextClass(percentage: number): string {
  if (percentage < 20) return 'text-destructive'
  if (percentage < 40) return 'text-amber-700'
  return 'text-foreground'
}

export function ShuttleStatusCard({
  shuttles,
  isReadOnly = false,
  className,
}: ShuttleStatusCardProps) {
  return (
    <Card className={cn('border border-border shadow-none ring-0', className)}>
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">Shuttle Status</CardTitle>
        <CardDescription>
          Live shuttle telemetry and battery readiness.
        </CardDescription>
        <CardAction>
          <Button asChild variant="outline" size="sm">
            <Link to="/shuttle">
              <span>{isReadOnly ? 'Inspect fleet' : 'Manage shuttle'}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {shuttles.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/40 px-4 py-8 text-center">
            <Cpu
              className="mb-2 size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              No shuttles registered
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Shuttle status and battery telemetry will appear once a unit is
              configured.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {shuttles.map((shuttle) => {
              const BatteryIcon =
                shuttle.status === 'IDLE' && shuttle.battery_percentage < 100
                  ? BatteryCharging
                  : getBatteryIcon(shuttle.battery_percentage)

              return (
                <div
                  key={shuttle.id}
                  className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                        <Cpu className="size-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-foreground">
                          {shuttle.identifier}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Updated {formatDateTime(shuttle.updated_at)}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={shuttle.status} />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <BatteryIcon className="size-3.5" aria-hidden="true" />
                        <span>Battery level</span>
                      </span>
                      <span
                        className={cn(
                          'font-medium tabular-nums',
                          getBatteryTextClass(shuttle.battery_percentage)
                        )}
                      >
                        {shuttle.battery_percentage}%
                      </span>
                    </div>
                    <Progress
                      value={shuttle.battery_percentage}
                      aria-label={`${shuttle.identifier} battery level`}
                      className="h-2"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
