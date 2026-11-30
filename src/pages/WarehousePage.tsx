import { useMemo, useState } from 'react'
import { AlertCircle, Eye, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  LoadPalletDialog,
  LocationDetailContent,
  LocationDetailPanel,
  UnloadPalletDialog,
  WarehouseCapacitySummary,
  WarehouseFiltersBar,
  WarehouseGrid,
  WarehouseSkeleton,
} from '@/components/warehouse'
import { useAuth } from '@/hooks/useAuth'
import { useWarehouseData } from '@/hooks/useWarehouseData'
import { formatDateTime } from '@/lib/formatters'
import type {
  LoadPalletPayload,
  LocationFilterMode,
  UnloadPalletPayload,
  WarehouseLocation,
} from '@/types/warehouse'

function matchesFilter(
  location: WarehouseLocation,
  mode: LocationFilterMode,
  normalizedQuery: string
): boolean {
  if (mode === 'OCCUPIED' && !location.is_occupied) return false
  if (
    mode === 'AVAILABLE' &&
    (location.location_type !== 'STORAGE' || location.is_occupied)
  ) {
    return false
  }
  if (mode === 'TRANSFER' && location.location_type !== 'TRANSFER') {
    return false
  }

  if (!normalizedQuery) return true

  const haystack = [
    location.code,
    location.location_type,
    location.pallet?.pallet_number ?? '',
    location.pallet?.barcode ?? '',
    location.pallet?.product_name ?? '',
  ]
    .join(' ')
    .toLowerCase()

  return haystack.includes(normalizedQuery)
}

export function WarehousePage() {
  const { user, hasRole } = useAuth()
  const {
    locations,
    occupancy,
    shuttles,
    selectedLocation,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    error,
    lastUpdatedAt,
    selectLocation,
    refresh,
    loadPallet,
    unloadPallet,
  } = useWarehouseData()

  const [filterMode, setFilterMode] = useState<LocationFilterMode>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isMobileDetailOpen, setIsMobileDetailOpen] = useState(false)
  const [loadTargetCode, setLoadTargetCode] = useState<string | null>(null)
  const [unloadTargetLocation, setUnloadTargetLocation] =
    useState<WarehouseLocation | null>(null)

  const canOperate = hasRole('ADMIN', 'TECHNICIAN')
  const isAuditor = user?.role === 'AUDITOR'

  const counts = useMemo(() => {
    const occupied = locations.filter((loc) => loc.is_occupied).length
    const available = locations.filter(
      (loc) => loc.location_type === 'STORAGE' && !loc.is_occupied
    ).length
    const transfer = locations.filter(
      (loc) => loc.location_type === 'TRANSFER'
    ).length

    return {
      all: locations.length,
      occupied,
      available,
      transfer,
    }
  }, [locations])

  const matchingCodes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    return new Set(
      locations
        .filter((loc) => matchesFilter(loc, filterMode, normalizedQuery))
        .map((loc) => loc.code)
    )
  }, [locations, filterMode, searchQuery])

  function handleSelectLocation(code: string) {
    selectLocation(code)
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 1023px)').matches
    ) {
      setIsMobileDetailOpen(true)
    }
  }

  async function handleLoadSubmit(payload: LoadPalletPayload) {
    const result = await loadPallet(payload)
    setLoadTargetCode(null)
    toast.success(result.message, {
      description: `${result.pallet.pallet_number} placed in ${payload.location_code}.`,
    })
  }

  async function handleUnloadConfirm(payload: UnloadPalletPayload) {
    const result = await unloadPallet(payload)
    setUnloadTargetLocation(null)
    toast.success(result.message, {
      description: `${result.pallet.pallet_number} returned to A1.`,
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouse"
        description="5×5 facility floor map, live storage capacity, and bay-level pallet operations."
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

      {error && locations.length > 0 && (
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
        <WarehouseSkeleton />
      ) : error && locations.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load warehouse layout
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
          {occupancy && <WarehouseCapacitySummary occupancy={occupancy} />}

          <WarehouseFiltersBar
            filterMode={filterMode}
            onFilterModeChange={setFilterMode}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            counts={counts}
            matchingCount={matchingCodes.size}
          />

          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <WarehouseGrid
                locations={locations}
                matchingCodes={matchingCodes}
                selectedCode={selectedLocation?.code ?? null}
                onSelectLocation={handleSelectLocation}
              />
            </div>

            <div className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block">
              <LocationDetailPanel
                location={selectedLocation}
                palletDetail={selectedPalletDetail}
                isLoadingDetail={isLoadingDetail}
                canOperate={canOperate}
                onRequestLoad={(code) => setLoadTargetCode(code)}
                onRequestUnload={(loc) => setUnloadTargetLocation(loc)}
              />
            </div>
          </div>
        </div>
      )}

      <Sheet open={isMobileDetailOpen} onOpenChange={setIsMobileDetailOpen}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-sm">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Location Details</SheetTitle>
            <SheetDescription>
              Bay occupancy, pallet record, and allowed operations.
            </SheetDescription>
          </SheetHeader>
          <div className="p-4">
            <LocationDetailContent
              location={selectedLocation}
              palletDetail={selectedPalletDetail}
              isLoadingDetail={isLoadingDetail}
              canOperate={canOperate}
              onRequestLoad={(code) => {
                setIsMobileDetailOpen(false)
                setLoadTargetCode(code)
              }}
              onRequestUnload={(loc) => {
                setIsMobileDetailOpen(false)
                setUnloadTargetLocation(loc)
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <LoadPalletDialog
        open={loadTargetCode !== null}
        locationCode={loadTargetCode}
        shuttles={shuttles}
        onOpenChange={(open) => {
          if (!open) setLoadTargetCode(null)
        }}
        onSubmit={handleLoadSubmit}
      />

      <UnloadPalletDialog
        open={unloadTargetLocation !== null}
        location={unloadTargetLocation}
        shuttles={shuttles}
        onOpenChange={(open) => {
          if (!open) setUnloadTargetLocation(null)
        }}
        onConfirm={handleUnloadConfirm}
      />
    </div>
  )
}
