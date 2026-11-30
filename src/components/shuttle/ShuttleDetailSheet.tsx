import {
  AlertCircle,
  BatteryCharging,
  Cpu,
  Eye,
  History,
  SlidersHorizontal,
} from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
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
import type { PalletMovement, ShuttleSummary } from '@/types/dashboard'

export interface ShuttleDetailSheetProps {
  open: boolean
  shuttle: ShuttleSummary | null
  movements: readonly PalletMovement[]
  isLoadingDetail: boolean
  detailError: string | null
  canManage: boolean
  onOpenChange: (open: boolean) => void
  onRetryDetail: () => void
  onEditStatus: (shuttle: ShuttleSummary) => void
  onEditBattery: (shuttle: ShuttleSummary) => void
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  )
}

export function ShuttleDetailSheet({
  open,
  shuttle,
  movements,
  isLoadingDetail,
  detailError,
  canManage,
  onOpenChange,
  onRetryDetail,
  onEditStatus,
  onEditBattery,
}: ShuttleDetailSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <Cpu className="size-4 text-primary" aria-hidden="true" />
            <span>{shuttle?.identifier ?? 'Shuttle Details'}</span>
          </SheetTitle>
          <SheetDescription>
            Operational status, battery level, and recent pallet movements.
          </SheetDescription>
        </SheetHeader>

        {shuttle && (
          <div className="space-y-5 p-4">
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-muted-foreground">
                    Shuttle Identifier
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-foreground">
                    {shuttle.identifier}
                  </div>
                </div>
                <StatusBadge status={shuttle.status} />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Battery Level</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {shuttle.battery_percentage}%
                  </span>
                </div>
                <Progress
                  value={shuttle.battery_percentage}
                  aria-label={`${shuttle.identifier} battery level`}
                  className="h-2"
                />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Shuttle Record
              </div>
              <div className="divide-y divide-border">
                <DetailRow
                  label="Created"
                  value={formatDateTime(shuttle.created_at)}
                />
                <DetailRow
                  label="Last Updated"
                  value={formatDateTime(shuttle.updated_at)}
                />
              </div>
            </div>

            {canManage ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onEditStatus(shuttle)}
                  className="gap-2"
                >
                  <SlidersHorizontal className="size-4" aria-hidden="true" />
                  <span>Update Status</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onEditBattery(shuttle)}
                  className="gap-2"
                >
                  <BatteryCharging className="size-4" aria-hidden="true" />
                  <span>Update Battery</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Read-only access: only administrators can update shuttle
                  status or battery.
                </span>
              </div>
            )}

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Recent Pallet Movements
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
                    No pallet movements for {shuttle.identifier}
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
                        <div className="flex items-center gap-2">
                          <StatusBadge status={movement.operation} />
                          <span className="font-medium text-foreground">
                            {movement.pallet_number}
                          </span>
                        </div>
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
                          By {movement.performed_by_username}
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
