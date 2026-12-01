import { AlertCircle, Eye, RefreshCw } from 'lucide-react'

import { PageHeader } from '@/components/layout/PageHeader'
import {
  MovementDetailSheet,
  MovementFiltersBar,
  MovementHistorySkeleton,
  MovementHistoryTable,
  MovementSummaryCards,
} from '@/components/movements'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'
import { useMovementHistoryData } from '@/hooks/useMovementHistoryData'
import { formatDateTime } from '@/lib/formatters'

export function MovementHistoryPage() {
  const { user } = useAuth()
  const isAuditor = user?.role === 'AUDITOR'

  const {
    movements,
    filteredMovements,
    summary,
    shuttleOptions,
    operatorOptions,
    filters,
    page,
    pageSize,
    totalCount,
    ordering,
    selectedMovement,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingPalletDetail,
    palletDetailError,
    error,
    lastUpdatedAt,
    setFilters,
    setPage,
    setPageSize,
    setOrdering,
    resetFilters,
    selectMovement,
    retryPalletDetail,
    refresh,
  } = useMovementHistoryData()

  const hasActiveFilters =
    filters.operation !== 'ALL' ||
    filters.palletNumber.trim().length > 0 ||
    filters.shuttleIdentifier !== 'ALL' ||
    filters.operator !== 'ALL' ||
    filters.dateFrom.length > 0 ||
    filters.dateTo.length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Movement History"
        description="Read-only audit log of pallet load and unload transfers across the warehouse."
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

      {error && movements.length > 0 && (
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
        <MovementHistorySkeleton />
      ) : error && movements.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load movement history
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
          <MovementSummaryCards summary={summary} />

          <MovementFiltersBar
            filters={filters}
            summary={summary}
            shuttleOptions={shuttleOptions}
            operatorOptions={operatorOptions}
            filteredCount={totalCount}
            onChangeFilters={setFilters}
            onResetFilters={resetFilters}
          />

          <MovementHistoryTable
            movements={filteredMovements}
            totalCount={totalCount}
            page={page}
            pageSize={pageSize}
            ordering={ordering}
            hasActiveFilters={hasActiveFilters}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onOrderingChange={setOrdering}
            onResetFilters={resetFilters}
            onViewDetails={(movement) => selectMovement(movement.id)}
          />
        </div>
      )}

      <MovementDetailSheet
        open={selectedMovement !== null}
        movement={selectedMovement}
        palletDetail={selectedPalletDetail}
        isLoadingPalletDetail={isLoadingPalletDetail}
        palletDetailError={palletDetailError}
        onOpenChange={(open) => {
          if (!open) selectMovement(null)
        }}
        onRetryPalletDetail={retryPalletDetail}
      />
    </div>
  )
}
