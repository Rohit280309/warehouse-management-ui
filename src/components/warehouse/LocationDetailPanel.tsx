import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CheckCircle2,
  Eye,
  MapPin,
  Package,
} from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/formatters'
import type { PalletDetail, WarehouseLocation } from '@/types/warehouse'

export interface LocationDetailContentProps {
  location: WarehouseLocation | null
  palletDetail: PalletDetail | null
  isLoadingDetail: boolean
  canOperate: boolean
  onRequestLoad: (locationCode: string) => void
  onRequestUnload: (location: WarehouseLocation) => void
}

function DetailRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  )
}

export function LocationDetailContent({
  location,
  palletDetail,
  isLoadingDetail,
  canOperate,
  onRequestLoad,
  onRequestUnload,
}: LocationDetailContentProps) {
  if (!location) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
        <MapPin
          className="mb-2 size-5 text-muted-foreground"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-foreground">
          No location selected
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Select any bay in the 5×5 warehouse grid to inspect pallet contents or
          perform load/unload operations.
        </p>
      </div>
    )
  }

  const isTransfer = location.location_type === 'TRANSFER'
  const isOccupied = location.is_occupied && location.pallet !== null
  const latestMovement = palletDetail?.movements?.[0] ?? null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3.5">
        <div className="space-y-0.5">
          <div className="font-mono text-lg font-semibold text-foreground">
            {location.code}
          </div>
          <div className="text-xs text-muted-foreground">
            {isTransfer ? 'Inbound / Outbound Transfer Point' : 'Storage Bay'}
          </div>
        </div>

        {isTransfer ? (
          <Badge
            variant="outline"
            data-testid="location-detail-status"
            className="gap-1 border-amber-300 bg-amber-50 text-amber-900"
          >
            <ArrowLeftRight className="size-3" aria-hidden="true" />
            <span>Transfer</span>
          </Badge>
        ) : isOccupied ? (
          <Badge
            variant="outline"
            data-testid="location-detail-status"
            className="gap-1 border-primary/40 bg-primary/10 text-primary"
          >
            <Package className="size-3" aria-hidden="true" />
            <span>Occupied</span>
          </Badge>
        ) : (
          <Badge
            variant="outline"
            data-testid="location-detail-status"
            className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700"
          >
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Available</span>
          </Badge>
        )}
      </div>

      {isTransfer ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5 text-xs leading-relaxed text-amber-950">
          Location <span className="font-mono font-semibold">A1</span> serves
          as the facility transfer point. Inbound pallets enter here before
          being loaded into bays A2–E5, and unloaded pallets return to A1.
        </div>
      ) : isOccupied && location.pallet ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-3.5">
            <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Stored Pallet
            </div>
            <div className="divide-y divide-border">
              <DetailRow
                label="Pallet Number"
                value={location.pallet.pallet_number}
              />
              <DetailRow label="Barcode" value={location.pallet.barcode} />
              <DetailRow
                label="Product"
                value={location.pallet.product_name}
              />
              <DetailRow label="Quantity" value={location.pallet.quantity} />
            </div>
          </div>

          {isLoadingDetail ? (
            <div className="space-y-2 rounded-lg border border-border p-3.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : (
            palletDetail && (
              <div className="rounded-lg border border-border bg-muted/20 p-3.5">
                <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Record Metadata
                </div>
                <div className="divide-y divide-border">
                  <DetailRow
                    label="Stored / Updated"
                    value={formatDateTime(palletDetail.updated_at)}
                  />
                  {latestMovement && (
                    <div className="flex items-center justify-between gap-2 py-1.5 text-sm">
                      <span className="text-muted-foreground">
                        Last Movement
                      </span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={latestMovement.operation} />
                        <span className="font-mono text-xs text-foreground">
                          {latestMovement.source_location_code} →{' '}
                          {latestMovement.destination_location_code}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          <Separator />

          {canOperate ? (
            <Button
              type="button"
              variant="outline"
              data-testid="unload-pallet-button"
              onClick={() => onRequestUnload(location)}
              className="w-full gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <ArrowUpFromLine className="size-4" aria-hidden="true" />
              <span>Unload Pallet to A1</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Eye className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Read-only access: unload actions are disabled.</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            This storage bay is currently empty and ready to receive a pallet
            from transfer point <span className="font-mono font-medium">A1</span>.
          </p>

          <Separator />

          {canOperate ? (
            <Button
              type="button"
              data-testid="load-pallet-button"
              onClick={() => onRequestLoad(location.code)}
              className="w-full gap-2"
            >
              <ArrowDownToLine className="size-4" aria-hidden="true" />
              <span>Load Pallet into {location.code}</span>
            </Button>
          ) : (
            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Eye className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Read-only access: load actions are disabled.</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function LocationDetailPanel(props: LocationDetailContentProps) {
  return (
    <Card
      data-testid="location-detail-panel"
      className="border border-border shadow-none ring-0"
    >
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">Location Details</CardTitle>
        <CardDescription>
          Bay occupancy, stored pallet record, and allowed operations.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LocationDetailContent {...props} />
      </CardContent>
    </Card>
  )
}
