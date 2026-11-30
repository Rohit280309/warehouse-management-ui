import { Search, X } from 'lucide-react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PalletInventorySummary } from '@/hooks/usePalletsData'
import type { PalletStatusFilter } from '@/types/warehouse'

export interface PalletFiltersBarProps {
  statusFilter: PalletStatusFilter
  onStatusFilterChange: (filter: PalletStatusFilter) => void
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  summary: PalletInventorySummary
  filteredCount: number
}

const STATUS_OPTIONS: ReadonlyArray<{
  value: PalletStatusFilter
  label: string
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'IN_WAREHOUSE', label: 'In Warehouse' },
  { value: 'UNLOADED', label: 'Unloaded' },
]

export function PalletFiltersBar({
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  summary,
  filteredCount,
}: PalletFiltersBarProps) {
  const counts: Record<PalletStatusFilter, number> = {
    ALL: summary.totalPallets,
    IN_WAREHOUSE: summary.inWarehouseCount,
    UNLOADED: summary.unloadedCount,
  }

  const hasActiveFilters =
    statusFilter !== 'ALL' || searchQuery.trim().length > 0

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter pallets by storage status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {STATUS_OPTIONS.map((option) => {
            const active = statusFilter === option.value
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => onStatusFilterChange(option.value)}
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
                  {counts[option.value]}
                </span>
              </Button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Search pallet #, barcode, product..."
              aria-label="Search pallets by pallet number, barcode, or product name"
              className="pr-8 pl-8"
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

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onStatusFilterChange('ALL')
                onSearchQueryChange('')
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
        <span>
          Showing <span className="font-medium text-foreground">{filteredCount}</span>{' '}
          {filteredCount === 1 ? 'pallet' : 'pallets'}
        </span>
      </div>
    </div>
  )
}
