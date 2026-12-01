import { Fragment } from 'react'
import { ArrowLeftRight, CheckCircle2, Package } from 'lucide-react'
import { cn } from 'cn'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { WarehouseLocation } from '@/types/warehouse'

const GRID_ROWS = ['A', 'B', 'C', 'D', 'E'] as const
const GRID_COLUMNS = [1, 2, 3, 4, 5] as const

export interface WarehouseGridProps {
  locations: readonly WarehouseLocation[]
  matchingCodes: ReadonlySet<string>
  selectedCode: string | null
  onSelectLocation: (code: string) => void
}

interface GridCellButtonProps {
  location: WarehouseLocation
  isSelected: boolean
  isMatched: boolean
  onSelect: (code: string) => void
}

function GridCellButton({
  location,
  isSelected,
  isMatched,
  onSelect,
}: GridCellButtonProps) {
  const isTransfer = location.location_type === 'TRANSFER'
  const isOccupied = location.is_occupied

  return (
    <button
      type="button"
      data-testid={`warehouse-cell-${location.code}`}
      data-location-code={location.code}
      data-location-type={location.location_type}
      data-occupied={String(isOccupied)}
      onClick={() => onSelect(location.code)}
      aria-pressed={isSelected}
      aria-label={`Location ${location.code}, ${
        isTransfer
          ? 'Transfer Point'
          : isOccupied
            ? `Occupied by ${location.pallet?.pallet_number ?? 'pallet'}`
            : 'Available storage'
      }`}
      className={cn(
        'flex min-h-20 w-full cursor-pointer flex-col justify-between rounded-lg border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        isTransfer
          ? 'border-amber-300 bg-amber-50/80 text-amber-950 hover:bg-amber-50'
          : isOccupied
            ? 'border-primary/40 bg-primary/5 text-foreground hover:bg-primary/10'
            : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/40',
        isSelected && 'border-primary ring-2 ring-primary/40',
        !isMatched && 'opacity-35'
      )}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-xs font-semibold tracking-tight">
          {location.code}
        </span>
        {isTransfer ? (
          <ArrowLeftRight
            className="size-3.5 shrink-0 text-amber-700"
            aria-hidden="true"
          />
        ) : isOccupied ? (
          <Package
            className="size-3.5 shrink-0 text-primary"
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2
            className="size-3.5 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
        )}
      </div>

      {isTransfer ? (
        <div className="space-y-0.5">
          <div className="text-[11px] font-semibold text-amber-900">
            Transfer
          </div>
          <div className="truncate text-[10px] text-amber-800">I/O Point</div>
        </div>
      ) : isOccupied && location.pallet ? (
        <div className="space-y-0.5">
          <div className="truncate text-xs font-medium text-foreground">
            {location.pallet.pallet_number}
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {location.pallet.product_name}
          </div>
        </div>
      ) : (
        <div className="text-[11px] text-muted-foreground">Available</div>
      )}
    </button>
  )
}

export function WarehouseGrid({
  locations,
  matchingCodes,
  selectedCode,
  onSelectLocation,
}: WarehouseGridProps) {
  const locationByCode = new Map(locations.map((loc) => [loc.code, loc]))

  return (
    <Card className="border border-border shadow-none ring-0">
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">
          5×5 Warehouse Floor Map
        </CardTitle>
        <CardDescription>
          Click any bay to inspect details. A1 is the transfer point; A2–E5 are
          storage locations.
        </CardDescription>
      </CardHeader>

      <CardContent className="overflow-x-auto">
        {locations.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">
            No warehouse locations returned by the server.
          </div>
        ) : (
          <div className="min-w-[540px]">
            <div className="grid grid-cols-[28px_repeat(5,minmax(0,1fr))] gap-2">
              <div />
              {GRID_COLUMNS.map((col) => (
                <div
                  key={col}
                  className="pb-1 text-center font-mono text-xs font-medium text-muted-foreground"
                >
                  Col {col}
                </div>
              ))}

              {GRID_ROWS.map((row) => (
                <Fragment key={row}>
                  <div className="flex items-center justify-center font-mono text-xs font-medium text-muted-foreground">
                    {row}
                  </div>
                  {GRID_COLUMNS.map((col) => {
                    const code = `${row}${col}`
                    const location = locationByCode.get(code)
                    if (!location) {
                      return (
                        <div
                          key={code}
                          className="flex min-h-20 items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 font-mono text-xs text-muted-foreground"
                        >
                          {code}
                        </div>
                      )
                    }

                    return (
                      <GridCellButton
                        key={code}
                        location={location}
                        isSelected={selectedCode === code}
                        isMatched={matchingCodes.has(code)}
                        onSelect={onSelectLocation}
                      />
                    )
                  })}
                </Fragment>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
