import { CalendarClock } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { cn } from 'cn'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatShortDate, formatSignedDelta } from '@/lib/formatters'
import type { WarehouseHistorySummary } from '@/types/dashboard'

export interface HistoricalOccupancyCardProps {
  historySummary: WarehouseHistorySummary | null
  className?: string
}

interface ChartDatum {
  dateLabel: string
  snapshotDate: string
  occupied: number
  available: number
  occupancyPercentage: number
}

interface ChartTooltipProps {
  active?: boolean
  payload?: Array<{
    payload?: ChartDatum
  }>
}

function HistoricalChartTooltip({ active, payload }: ChartTooltipProps) {
  const item = payload?.[0]?.payload
  if (!active || !item) {
    return null
  }

  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-sm">
      <div className="font-semibold text-foreground">{item.snapshotDate}</div>
      <div className="mt-1 space-y-0.5 text-muted-foreground tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span>Occupied</span>
          <span className="font-medium text-foreground">{item.occupied}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>Available</span>
          <span className="font-medium text-foreground">{item.available}</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border pt-1">
          <span>Occupancy</span>
          <span className="font-medium text-foreground">
            {item.occupancyPercentage}%
          </span>
        </div>
      </div>
    </div>
  )
}

export function HistoricalOccupancyCard({
  historySummary,
  className,
}: HistoricalOccupancyCardProps) {
  const history = historySummary?.history ?? []
  const comparison = historySummary?.comparison

  const chartData: ChartDatum[] = history.map((snapshot) => ({
    dateLabel: formatShortDate(snapshot.snapshot_date),
    snapshotDate: snapshot.snapshot_date,
    occupied: snapshot.occupied_count,
    available: snapshot.free_count,
    occupancyPercentage: snapshot.occupancy_percentage,
  }))

  return (
    <Card className={cn('border border-border shadow-none ring-0', className)}>
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">
          Historical Occupancy (7-Day Snapshots)
        </CardTitle>
        <CardDescription>
          Daily occupied vs. available storage capacity from recorded warehouse
          snapshots.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {comparison && comparison.days_recorded > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Days recorded</div>
              <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                {comparison.days_recorded}
              </div>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Avg. occupied</div>
              <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                {comparison.average_occupied}
              </div>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Avg. free</div>
              <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                {comparison.average_free}
              </div>
            </div>
            <div className="rounded-md border border-border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">
                Net change vs. first
              </div>
              <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
                {formatSignedDelta(comparison.occupied_change_from_first)} slots
              </div>
            </div>
          </div>
        )}

        {chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/40 px-4 py-10 text-center">
            <CalendarClock
              className="mb-2 size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              No historical occupancy snapshots yet
            </p>
            <p className="mt-0.5 max-w-md text-xs text-muted-foreground">
              Daily storage capacity trends will appear here once warehouse
              snapshot records are captured.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-end gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-xs bg-chart-1" />
                <span>Occupied</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block size-2.5 rounded-xs bg-chart-5" />
                <span>Available</span>
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    axisLine={{ stroke: 'var(--border)' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<HistoricalChartTooltip />}
                    cursor={{ fill: 'var(--muted)', opacity: 0.45 }}
                  />
                  <Bar
                    dataKey="occupied"
                    stackId="capacity"
                    fill="var(--chart-1)"
                    radius={[0, 0, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="available"
                    stackId="capacity"
                    fill="var(--chart-5)"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
