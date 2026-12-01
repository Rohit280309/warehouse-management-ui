import { useState } from 'react'
import { AlertCircle, ArrowDownToLine, Eye, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/layout/PageHeader'
import {
  PalletDetailSheet,
  PalletFiltersBar,
  PalletInventoryTable,
  PalletSummaryCards,
  PalletsSkeleton,
} from '@/components/pallets'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  LoadPalletDialog,
  UnloadPalletDialog,
} from '@/components/warehouse'
import { useAuth } from '@/hooks/useAuth'
import { usePalletsData } from '@/hooks/usePalletsData'
import { formatDateTime } from '@/lib/formatters'
import type {
  LoadPalletPayload,
  PalletRecord,
  UnloadPalletPayload,
  WarehouseLocation,
} from '@/types/warehouse'

function toUnloadLocation(pallet: PalletRecord): WarehouseLocation {
  return {
    id: pallet.location ?? pallet.id,
    code: pallet.location_code ?? '',
    location_type: 'STORAGE',
    is_occupied: pallet.is_in_warehouse,
    pallet: {
      id: pallet.id,
      pallet_number: pallet.pallet_number,
      barcode: pallet.barcode,
      product_name: pallet.product_name,
      quantity: pallet.quantity,
    },
  }
}

export function PalletsPage() {
  const { user, hasRole } = useAuth()
  const canOperate = hasRole('ADMIN', 'TECHNICIAN')
  const isAuditor = user?.role === 'AUDITOR'

  const {
    pallets,
    summary,
    availableLocations,
    shuttles,
    selectedPallet,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    detailError,
    error,
    statusFilter,
    searchQuery,
    page,
    pageSize,
    totalCount,
    ordering,
    lastUpdatedAt,
    setStatusFilter,
    setSearchQuery,
    setPage,
    setPageSize,
    setOrdering,
    selectPallet,
    retryDetail,
    refresh,
    loadPallet,
    unloadPallet,
  } = usePalletsData(canOperate)

  const [isLoadDialogOpen, setIsLoadDialogOpen] = useState(false)
  const [unloadTargetPallet, setUnloadTargetPallet] =
    useState<PalletRecord | null>(null)

  const hasActiveFilters =
    statusFilter !== 'ALL' || searchQuery.trim().length > 0

  function handleResetFilters() {
    setStatusFilter('ALL')
    setSearchQuery('')
  }

  async function handleLoadSubmit(payload: LoadPalletPayload) {
    const result = await loadPallet(payload)
    setIsLoadDialogOpen(false)
    toast.success(result.message, {
      description: `${result.pallet.pallet_number} loaded into ${payload.location_code}.`,
    })
  }

  async function handleUnloadConfirm(payload: UnloadPalletPayload) {
    const result = await unloadPallet(payload)
    setUnloadTargetPallet(null)
    toast.success(result.message, {
      description: `${result.pallet.pallet_number} returned to A1.`,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pallets"
        description="Pallet inventory, current storage assignments, and movement audit history."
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
            {canOperate && (
              <Button
                type="button"
                size="sm"
                onClick={() => setIsLoadDialogOpen(true)}
                disabled={isLoading}
              >
                <ArrowDownToLine className="size-3.5" aria-hidden="true" />
                <span>Load Pallet</span>
              </Button>
            )}
          </>
        }
      />

      {error && pallets.length > 0 && (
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
        <PalletsSkeleton />
      ) : error && summary.totalPallets === 0 && pallets.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load pallet inventory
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
          <PalletSummaryCards summary={summary} />

          <PalletFiltersBar
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            summary={summary}
            filteredCount={totalCount}
          />

          <PalletInventoryTable
            pallets={pallets}
            totalCount={totalCount}
            page={page}
            pageSize={pageSize}
            ordering={ordering}
            canOperate={canOperate}
            hasActiveFilters={hasActiveFilters}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onOrderingChange={setOrdering}
            onResetFilters={handleResetFilters}
            onViewDetails={(pallet) => selectPallet(pallet.id)}
            onRequestUnload={(pallet) => setUnloadTargetPallet(pallet)}
          />
        </div>
      )}

      <PalletDetailSheet
        open={selectedPallet !== null}
        pallet={selectedPallet}
        palletDetail={selectedPalletDetail}
        isLoadingDetail={isLoadingDetail}
        detailError={detailError}
        canOperate={canOperate}
        onOpenChange={(open) => {
          if (!open) selectPallet(null)
        }}
        onRetryDetail={retryDetail}
        onRequestUnload={(pallet) => setUnloadTargetPallet(pallet)}
      />

      <LoadPalletDialog
        open={isLoadDialogOpen}
        locationCode={null}
        availableLocations={availableLocations}
        shuttles={shuttles}
        onOpenChange={setIsLoadDialogOpen}
        onSubmit={handleLoadSubmit}
      />

      <UnloadPalletDialog
        open={unloadTargetPallet !== null}
        location={
          unloadTargetPallet ? toUnloadLocation(unloadTargetPallet) : null
        }
        shuttles={shuttles}
        onOpenChange={(open) => {
          if (!open) setUnloadTargetPallet(null)
        }}
        onConfirm={handleUnloadConfirm}
      />
    </div>
  )
}
