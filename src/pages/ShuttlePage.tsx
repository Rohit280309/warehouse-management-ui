import { useState } from 'react'
import { AlertCircle, Eye, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/layout/PageHeader'
import {
  ShuttleDetailSheet,
  ShuttleSkeleton,
  ShuttleSummaryCards,
  ShuttleTable,
  UpdateShuttleBatteryDialog,
  UpdateShuttleStatusDialog,
} from '@/components/shuttle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { useShuttlesData } from '@/hooks/useShuttlesData'
import { formatDateTime } from '@/lib/formatters'
import type { ShuttleSummary } from '@/types/dashboard'
import type {
  UpdateShuttleBatteryPayload,
  UpdateShuttleStatusPayload,
} from '@/types/shuttle'

export function ShuttlePage() {
  const { user, hasRole } = useAuth()
  const canManage = hasRole('ADMIN')
  const isAuditor = user?.role === 'AUDITOR'

  const {
    shuttles,
    summary,
    selectedShuttle,
    selectedShuttleMovements,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    detailError,
    error,
    lastUpdatedAt,
    selectShuttle,
    retryDetail,
    refresh,
    updateStatus,
    updateBattery,
  } = useShuttlesData()

  const [statusTarget, setStatusTarget] = useState<ShuttleSummary | null>(null)
  const [batteryTarget, setBatteryTarget] = useState<ShuttleSummary | null>(
    null
  )

  async function handleStatusSubmit(
    id: string,
    payload: UpdateShuttleStatusPayload
  ) {
    const updated = await updateStatus(id, payload)
    setStatusTarget(null)
    toast.success(`Shuttle ${updated.identifier} status updated`, {
      description: `Status is now ${updated.status}.`,
    })
  }

  async function handleBatterySubmit(
    id: string,
    payload: UpdateShuttleBatteryPayload
  ) {
    const updated = await updateBattery(id, payload)
    setBatteryTarget(null)
    toast.success(`Shuttle ${updated.identifier} battery updated`, {
      description: `Battery level is now ${updated.battery_percentage}%.`,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shuttle"
        description="Shuttle status, battery readiness, and pallet transfer information."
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

      {error && shuttles.length > 0 && (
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
        <ShuttleSkeleton />
      ) : error && shuttles.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load shuttle fleet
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
        <div className="space-y-6">
          <ShuttleSummaryCards summary={summary} />

          <ShuttleTable
            shuttles={shuttles}
            canManage={canManage}
            onViewDetails={(shuttle) => selectShuttle(shuttle.id)}
            onEditStatus={(shuttle) => setStatusTarget(shuttle)}
            onEditBattery={(shuttle) => setBatteryTarget(shuttle)}
          />
        </div>
      )}

      <ShuttleDetailSheet
        open={selectedShuttle !== null}
        shuttle={selectedShuttle}
        movements={selectedShuttleMovements}
        isLoadingDetail={isLoadingDetail}
        detailError={detailError}
        canManage={canManage}
        onOpenChange={(open) => {
          if (!open) selectShuttle(null)
        }}
        onRetryDetail={retryDetail}
        onEditStatus={(shuttle) => setStatusTarget(shuttle)}
        onEditBattery={(shuttle) => setBatteryTarget(shuttle)}
      />

      <UpdateShuttleStatusDialog
        open={statusTarget !== null}
        shuttle={statusTarget}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null)
        }}
        onSubmit={handleStatusSubmit}
      />

      <UpdateShuttleBatteryDialog
        open={batteryTarget !== null}
        shuttle={batteryTarget}
        onOpenChange={(open) => {
          if (!open) setBatteryTarget(null)
        }}
        onSubmit={handleBatterySubmit}
      />
    </div>
  )
}
