import { ArrowLeftRight, CheckCircle2, Gauge, Layers3 } from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatPercentage } from '@/lib/formatters'
import type { OccupancyMetrics } from '@/types/dashboard'

export interface WarehouseCapacitySummaryProps {
  occupancy: OccupancyMetrics
}

export function WarehouseCapacitySummary({
  occupancy,
}: WarehouseCapacitySummaryProps) {
  return (
    <section aria-label="Warehouse capacity summary" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Storage Capacity"
          value={occupancy.total_storage_locations}
          subtitle="24 storage bays (A2–E5)"
          icon={Layers3}
        />
        <KpiCard
          title="Occupied Slots"
          value={occupancy.occupied_locations}
          subtitle="Currently holding pallets"
          icon={Layers3}
        />
        <KpiCard
          title="Available Slots"
          value={occupancy.available_locations}
          subtitle="Ready for inbound load"
          icon={CheckCircle2}
        />
        <KpiCard
          title="Transfer Point"
          value="A1"
          subtitle={`Occupancy: ${formatPercentage(occupancy.occupancy_percentage)}`}
          icon={ArrowLeftRight}
        />
      </div>

      <Card className="border border-border shadow-none ring-0">
        <CardContent className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex items-center gap-2 text-xs font-medium text-foreground">
            <Gauge className="size-4 text-primary" aria-hidden="true" />
            <span>Storage Utilization</span>
          </div>
          <div className="flex flex-1 items-center gap-3">
            <Progress
              value={occupancy.occupancy_percentage}
              aria-label="Storage utilization"
              className="h-2 flex-1"
            />
            <span className="text-xs font-semibold text-foreground tabular-nums">
              {formatPercentage(occupancy.occupancy_percentage)} (
              {occupancy.occupied_locations}/{occupancy.total_storage_locations})
            </span>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
