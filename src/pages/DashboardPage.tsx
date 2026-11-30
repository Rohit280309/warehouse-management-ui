import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  Eye,
  Gauge,
  Layers3,
  RefreshCw,
} from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import {
  DashboardSkeleton,
  HistoricalOccupancyCard,
  RecentMovementsCard,
  RoleShortcutsCard,
  ShuttleStatusCard,
  WarehouseUtilizationCard,
} from '@/components/dashboard'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { useDashboardData } from '@/hooks/useDashboardData'
import { formatDateTime, formatPercentage } from '@/lib/formatters'
import type { UserRole } from '@/types/auth'

const ROLE_SUBTITLES: Record<UserRole, string> = {
  ADMIN:
    'Complete facility overview across storage capacity, shuttle fleet, and recent pallet movements.',
  TECHNICIAN:
    'Live operational status, shuttle readiness, and quick shortcuts to pallet transfer workflows.',
  AUDITOR:
    'Read-only operational overview emphasizing warehouse capacity utilization and historical occupancy.',
}

export function DashboardPage() {
  const { user } = useAuth()
  const {
    overview,
    shuttles,
    historySummary,
    isLoading,
    isRefreshing,
    error,
    lastUpdatedAt,
    refresh,
  } = useDashboardData(10)

  const role: UserRole = user?.role ?? 'AUDITOR'
  const isAuditor = role === 'AUDITOR'
  const isTechnician = role === 'TECHNICIAN'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={ROLE_SUBTITLES[role]}
        actions={
          <>
            {isAuditor && (
              <Badge variant="secondary" className="gap-1">
                <Eye className="size-3" aria-hidden="true" />
                <span>Read-only access</span>
              </Badge>
            )}
            {lastUpdatedAt && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Updated {formatDateTime(lastUpdatedAt)}
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading || isRefreshing}
            >
              <RefreshCw
                className={isRefreshing ? 'size-3.5 animate-spin' : 'size-3.5'}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
          </>
        }
      />

      {error && overview && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <DashboardSkeleton />
      ) : error && !overview ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load dashboard data
                </h2>
                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
            <Button type="button" onClick={refresh}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        overview && (
          <div className="space-y-6">
            <section
              aria-label="Overview KPIs"
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <KpiCard
                title="Total Pallets"
                value={overview.total_pallets}
                subtitle="Tracked in facility inventory"
                icon={Boxes}
              />
              <KpiCard
                title="Occupied Storage"
                value={overview.occupied_locations}
                subtitle={`Of ${overview.total_storage_locations} storage locations`}
                icon={Layers3}
              />
              <KpiCard
                title="Available Storage"
                value={overview.available_locations}
                subtitle="Ready for pallet placement"
                icon={CheckCircle2}
              />
              <KpiCard
                title="Occupancy Rate"
                value={formatPercentage(overview.occupancy_percentage)}
                subtitle={`${overview.occupied_locations} occupied · ${overview.available_locations} free`}
                icon={Gauge}
              />
            </section>

            {isAuditor ? (
              <>
                <section
                  aria-label="Warehouse capacity and historical occupancy"
                  className="grid gap-6 lg:grid-cols-5"
                >
                  <WarehouseUtilizationCard
                    occupancy={overview}
                    className="lg:col-span-2"
                  />
                  <HistoricalOccupancyCard
                    historySummary={historySummary}
                    className="lg:col-span-3"
                  />
                </section>

                <section
                  aria-label="Audit activity and shuttle state"
                  className="grid gap-6 lg:grid-cols-3"
                >
                  <RecentMovementsCard
                    movements={overview.recent_movements}
                    className="lg:col-span-2"
                  />
                  <div className="space-y-6">
                    <ShuttleStatusCard shuttles={shuttles} isReadOnly />
                    <RoleShortcutsCard role={role} />
                  </div>
                </section>
              </>
            ) : isTechnician ? (
              <>
                <section
                  aria-label="Operations and shuttle readiness"
                  className="grid gap-6 lg:grid-cols-3"
                >
                  <RoleShortcutsCard role={role} />
                  <WarehouseUtilizationCard
                    occupancy={overview}
                    className="lg:col-span-1"
                  />
                  <ShuttleStatusCard shuttles={shuttles} />
                </section>

                <RecentMovementsCard movements={overview.recent_movements} />
              </>
            ) : (
              <>
                <section
                  aria-label="Storage utilization and shuttle status"
                  className="grid gap-6 lg:grid-cols-3"
                >
                  <WarehouseUtilizationCard
                    occupancy={overview}
                    className="lg:col-span-2"
                  />
                  <ShuttleStatusCard shuttles={shuttles} />
                </section>

                <RecentMovementsCard movements={overview.recent_movements} />

                <section
                  aria-label="Historical occupancy and shortcuts"
                  className="grid gap-6 lg:grid-cols-3"
                >
                  <HistoricalOccupancyCard
                    historySummary={historySummary}
                    className="lg:col-span-2"
                  />
                  <RoleShortcutsCard role={role} />
                </section>
              </>
            )}
          </div>
        )
      )}
    </div>
  )
}
