import { ArrowRight, CheckCircle2, Layers3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'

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
import { formatPercentage } from '@/lib/formatters'
import type { OccupancyMetrics } from '@/types/dashboard'

export interface WarehouseUtilizationCardProps {
  occupancy: OccupancyMetrics
  className?: string
}

export function WarehouseUtilizationCard({
  occupancy,
  className,
}: WarehouseUtilizationCardProps) {
  const {
    total_storage_locations,
    occupied_locations,
    available_locations,
    occupancy_percentage,
  } = occupancy

  const availablePercentage =
    total_storage_locations > 0
      ? Math.max(0, 100 - occupancy_percentage)
      : 0

  return (
    <Card className={cn('border border-border shadow-none ring-0', className)}>
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">
          Warehouse Utilization
        </CardTitle>
        <CardDescription>
          Occupied versus available storage capacity (excluding transfer point
          A1).
        </CardDescription>
        <CardAction>
          <Button asChild variant="outline" size="sm">
            <Link to="/warehouse">
              <span>View warehouse</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-foreground">
              Storage capacity used
            </span>
            <span className="text-sm font-semibold text-foreground tabular-nums">
              {formatPercentage(occupancy_percentage)} ({occupied_locations} /{' '}
              {total_storage_locations} locations)
            </span>
          </div>
          <Progress
            value={occupancy_percentage}
            aria-label="Warehouse storage occupancy percentage"
            className="h-2.5"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
              <Layers3 className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs text-muted-foreground">
                Occupied locations
              </div>
              <div className="text-lg font-semibold text-foreground tabular-nums">
                {occupied_locations}
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                {formatPercentage(occupancy_percentage)} of capacity
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-emerald-700">
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs text-muted-foreground">
                Available locations
              </div>
              <div className="text-lg font-semibold text-foreground tabular-nums">
                {available_locations}
              </div>
              <div className="text-xs text-muted-foreground tabular-nums">
                {formatPercentage(availablePercentage)} free
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
