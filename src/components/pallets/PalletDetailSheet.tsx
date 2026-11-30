import {
  AlertCircle,
  ArrowUpFromLine,
  Eye,
  History,
  Package,
} from 'lucide-react'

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
import { formatDateTime } from '@/lib/formatters'
import type { PalletDetail, PalletRecord } from '@/types/warehouse'

export interface PalletDetailSheetProps {
  open: boolean
  pallet: PalletRecord | null
  palletDetail: PalletDetail | null
  isLoadingDetail: boolean
  detailError: string | null
  canOperate: boolean
  onOpenChange: (open: boolean) => void
  onRetryDetail: () => void
  onRequestUnload: (pallet: PalletRecord) => void
}

function DetailRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  )
}

export function PalletDetailSheet({
  open,
  pallet,
  palletDetail,
  isLoadingDetail,
  detailError,
  canOperate,
  onOpenChange,
  onRetryDetail,
  onRequestUnload,
}: PalletDetailSheetProps) {
  const activePallet = palletDetail ?? pallet
  const movements = palletDetail?.movements ?? []

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <Package className="size-4 text-primary" aria-hidden="true" />
            <span>{activePallet?.pallet_number ?? 'Pallet Details'}</span>
          </SheetTitle>
          <SheetDescription>
            Complete pallet specification, storage status, and movement history.
          </SheetDescription>
        </SheetHeader>

        {activePallet && (
          <div className="space-y-5 p-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3.5">
              <div>
                <div className="text-xs text-muted-foreground">
                  Current Location
                </div>
                <div className="mt-0.5 font-mono text-base font-semibold text-foreground">
                  {activePallet.location_code ?? 'Unloaded (A1)'}
                </div>
              </div>

              {activePallet.is_in_warehouse ? (
                <Badge
                  variant="outline"
                  className="border-primary/40 bg-primary/10 text-primary"
                >
                  In Warehouse
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-border bg-muted text-muted-foreground"
                >
                  Unloaded
                </Badge>
              )}
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Pallet Information
              </div>
              <div className="divide-y divide-border">
                <DetailRow
                  label="Pallet Number"
                  value={activePallet.pallet_number}
                />
                <DetailRow label="Barcode" value={activePallet.barcode} />
                <DetailRow
                  label="Product Name"
                  value={activePallet.product_name}
                />
                <DetailRow label="Quantity" value={activePallet.quantity} />
                <DetailRow
                  label="Storage Status"
                  value={
                    activePallet.is_in_warehouse ? 'In Warehouse' : 'Unloaded'
                  }
                />
                <DetailRow
                  label="Created"
                  value={formatDateTime(activePallet.created_at)}
                />
                <DetailRow
                  label="Last Updated"
                  value={formatDateTime(activePallet.updated_at)}
                />
              </div>
            </div>

            {canOperate && activePallet.is_in_warehouse ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onRequestUnload(activePallet)}
                className="w-full gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <ArrowUpFromLine className="size-4" aria-hidden="true" />
                <span>Unload Pallet from {activePallet.location_code}</span>
              </Button>
            ) : (
              !canOperate && (
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                  <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Read-only access: pallet operations are disabled.</span>
                </div>
              )
            )}

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Movement History
                </h3>
                {!isLoadingDetail && !detailError && (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {movements.length}{' '}
                    {movements.length === 1 ? 'record' : 'records'}
                  </span>
                )}
              </div>

              {isLoadingDetail ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-16 w-full rounded-lg" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                </div>
              ) : detailError ? (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    <span>{detailError}</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={onRetryDetail}
                  >
                    Retry
                  </Button>
                </div>
              ) : movements.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/30 px-4 py-6 text-center">
                  <History
                    className="mb-1.5 size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-medium text-foreground">
                    No movements recorded
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {movements.map((movement) => (
                    <div
                      key={movement.id}
                      className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={movement.operation} />
                        <span className="text-muted-foreground tabular-nums">
                          {formatDateTime(movement.created_at)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-foreground">
                        <span className="font-mono font-medium">
                          {movement.source_location_code} →{' '}
                          {movement.destination_location_code}
                        </span>
                        <span className="text-muted-foreground">
                          {movement.shuttle_identifier} ·{' '}
                          {movement.performed_by_username}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
