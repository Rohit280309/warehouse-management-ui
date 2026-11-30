import { Search, X } from 'lucide-react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { LocationFilterMode } from '@/types/warehouse'

export interface WarehouseFiltersBarProps {
  filterMode: LocationFilterMode
  onFilterModeChange: (mode: LocationFilterMode) => void
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  counts: {
    all: number
    occupied: number
    available: number
    transfer: number
  }
  matchingCount: number
}

const FILTER_OPTIONS: ReadonlyArray<{
  value: LocationFilterMode
  label: string
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'OCCUPIED', label: 'Occupied' },
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'TRANSFER', label: 'Transfer Point' },
]

export function WarehouseFiltersBar({
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  counts,
  matchingCount,
}: WarehouseFiltersBarProps) {
  const countMap: Record<LocationFilterMode, number> = {
    ALL: counts.all,
    OCCUPIED: counts.occupied,
    AVAILABLE: counts.available,
    TRANSFER: counts.transfer,
  }

  const hasActiveFilter = filterMode !== 'ALL' || searchQuery.trim().length > 0

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter warehouse locations"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filterMode === option.value
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => onFilterModeChange(option.value)}
                aria-pressed={active}
                className="gap-1.5"
              >
                <span>{option.label}</span>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[11px] tabular-nums',
                    active
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  {countMap[option.value]}
                </span>
              </Button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Search code, pallet, product..."
              aria-label="Search warehouse locations or pallets"
              className="pl-8 pr-8"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
              >
                <X className="size-3" aria-hidden="true" />
              </Button>
            )}
          </div>

          {hasActiveFilter && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onFilterModeChange('ALL')
                onSearchQueryChange('')
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-xs border border-amber-400 bg-amber-100" />
            <span>A1 Transfer Point</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-xs border border-primary/50 bg-primary/15" />
            <span>Occupied Storage</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-xs border border-border bg-card" />
            <span>Available Storage</span>
          </span>
        </div>

        <span className="tabular-nums">
          {matchingCount} of {counts.all} locations highlighted
        </span>
      </div>
    </div>
  )
}
