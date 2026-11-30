import { AlertCircle, ArrowRight, Eye, History, Package } from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatMovementReference } from '@/lib/formatters'
import type { PalletMovement } from '@/types/dashboard'
import type { PalletDetail } from '@/types/warehouse'

export interface MovementDetailSheetProps {
  open: boolean
  movement: PalletMovement | null
  palletDetail: PalletDetail | null
  isLoadingPalletDetail: boolean
  palletDetailError: string | null
  onOpenChange: (open: boolean) => void
  onRetryPalletDetail: () => void
}

function DetailRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  )
}

export function MovementDetailSheet({
  open,
  movement,
  palletDetail,
  isLoadingPalletDetail,
  palletDetailError,
  onOpenChange,
  onRetryPalletDetail,
}: MovementDetailSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <History className="size-4 text-primary" aria-hidden="true" />
            <span>
              {movement
                ? formatMovementReference(movement.id)
                : 'Movement Details'}
            </span>
          </SheetTitle>
          <SheetDescription>
            Immutable movement audit record and associated pallet details.
          </SheetDescription>
        </SheetHeader>

        {movement && (
          <div className="space-y-5 p-4">
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-muted-foreground">
                  Transfer Route
                </div>
                <StatusBadge status={movement.operation} />
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-md border border-border bg-card p-3 text-center">
                <div>
                  <div className="text-[11px] text-muted-foreground uppercase">
                    Source
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {movement.source_location_code}
                  </div>
                </div>
                <ArrowRight
                  className="size-4 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-[11px] text-muted-foreground uppercase">
                    Destination
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {movement.destination_location_code}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Movement Record
              </div>
              <div className="divide-y divide-border">
                <DetailRow
                  label="Shuttle"
                  value={movement.shuttle_identifier}
                />
                <DetailRow
                  label="Performed By"
                  value={movement.performed_by_username}
                />
                <DetailRow
                  label="Timestamp"
                  value={formatDateTime(movement.created_at)}
                />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Package className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Associated Pallet
                </h3>
              </div>

              {isLoadingPalletDetail ? (
                <div className="space-y-2 rounded-lg border border-border p-3.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : palletDetailError ? (
                <div className="space-y-3">
                  <div
                    role="alert"
                    className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{palletDetailError}</span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={onRetryPalletDetail}
                    >
                      Retry
                    </Button>
                  </div>

                  <div className="rounded-lg border border-border bg-card p-3.5">
                    <div className="divide-y divide-border">
                      <DetailRow
                        label="Pallet Number"
                        value={movement.pallet_number}
                      />
                      <DetailRow label="Barcode" value={movement.barcode} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-border bg-card p-3.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {palletDetail?.pallet_number ?? movement.pallet_number}
                    </span>
                    {palletDetail &&
                      (palletDetail.is_in_warehouse ? (
                        <Badge
                          variant="outline"
                          className="border-primary/40 bg-primary/10 text-primary"
                        >
                          In Warehouse ({palletDetail.location_code})
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-border bg-muted text-muted-foreground"
                        >
                          Unloaded
                        </Badge>
                      ))}
                  </div>
                  <div className="divide-y divide-border">
                    <DetailRow
                      label="Barcode"
                      value={palletDetail?.barcode ?? movement.barcode}
                    />
                    {palletDetail && (
                      <>
                        <DetailRow
                          label="Product Name"
                          value={palletDetail.product_name}
                        />
                        <DetailRow
                          label="Quantity"
                          value={palletDetail.quantity}
                        />
                        <DetailRow
                          label="Current Location"
                          value={palletDetail.location_code ?? 'Unloaded (A1)'}
                        />
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Eye className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Audit trail record: movement history entries are read-only.
              </span>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
