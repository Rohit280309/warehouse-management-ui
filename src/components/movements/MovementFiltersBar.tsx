import { Search, X } from 'lucide-react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type {
  MovementHistoryFilters,
  MovementHistorySummary,
  OperationFilter,
} from '@/hooks/useMovementHistoryData'

export interface MovementFiltersBarProps {
  filters: MovementHistoryFilters
  summary: MovementHistorySummary
  shuttleOptions: readonly string[]
  operatorOptions: readonly string[]
  filteredCount: number
  onChangeFilters: (
    updater: (prev: MovementHistoryFilters) => MovementHistoryFilters
  ) => void
  onResetFilters: () => void
}

const OPERATION_OPTIONS: ReadonlyArray<{
  value: OperationFilter
  label: string
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'LOAD', label: 'LOAD' },
  { value: 'UNLOAD', label: 'UNLOAD' },
]

const SELECT_CLASS_NAME =
  'h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'

export function MovementFiltersBar({
  filters,
  summary,
  shuttleOptions,
  operatorOptions,
  filteredCount,
  onChangeFilters,
  onResetFilters,
}: MovementFiltersBarProps) {
  const counts: Record<OperationFilter, number> = {
    ALL: summary.total,
    LOAD: summary.loadCount,
    UNLOAD: summary.unloadCount,
  }

  const hasActiveFilters =
    filters.operation !== 'ALL' ||
    filters.palletNumber.trim().length > 0 ||
    filters.shuttleIdentifier !== 'ALL' ||
    filters.operator !== 'ALL' ||
    filters.dateFrom.length > 0 ||
    filters.dateTo.length > 0

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-3.5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter movements by operation type"
          className="flex flex-wrap items-center gap-1.5"
        >
          {OPERATION_OPTIONS.map((option) => {
            const active = filters.operation === option.value
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() =>
                  onChangeFilters((prev) => ({
                    ...prev,
                    operation: option.value,
                  }))
                }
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
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={filters.palletNumber}
              onChange={(event) =>
                onChangeFilters((prev) => ({
                  ...prev,
                  palletNumber: event.target.value,
                }))
              }
              placeholder="Filter by pallet number..."
              aria-label="Filter by pallet number"
              className="pr-8 pl-8"
            />
            {filters.palletNumber && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() =>
                  onChangeFilters((prev) => ({ ...prev, palletNumber: '' }))
                }
                aria-label="Clear pallet search"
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
              onClick={onResetFilters}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="movement-shuttle-filter" className="text-xs">
            Shuttle
          </Label>
          <select
            id="movement-shuttle-filter"
            value={filters.shuttleIdentifier}
            onChange={(event) =>
              onChangeFilters((prev) => ({
                ...prev,
                shuttleIdentifier: event.target.value,
              }))
            }
            className={SELECT_CLASS_NAME}
          >
            <option value="ALL">All shuttles</option>
            {shuttleOptions.map((shuttle) => (
              <option key={shuttle} value={shuttle}>
                {shuttle}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="movement-operator-filter" className="text-xs">
            Operator
          </Label>
          <select
            id="movement-operator-filter"
            value={filters.operator}
            onChange={(event) =>
              onChangeFilters((prev) => ({
                ...prev,
                operator: event.target.value,
              }))
            }
            className={SELECT_CLASS_NAME}
          >
            <option value="ALL">All operators</option>
            {operatorOptions.map((operator) => (
              <option key={operator} value={operator}>
                {operator}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label htmlFor="movement-date-from" className="text-xs">
            From Date
          </Label>
          <Input
            id="movement-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(event) =>
              onChangeFilters((prev) => ({
                ...prev,
                dateFrom: event.target.value,
              }))
            }
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="movement-date-to" className="text-xs">
            To Date
          </Label>
          <Input
            id="movement-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(event) =>
              onChangeFilters((prev) => ({
                ...prev,
                dateTo: event.target.value,
              }))
            }
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
        <span>
          Showing{' '}
          <span className="font-medium text-foreground">{filteredCount}</span>{' '}
          {filteredCount === 1 ? 'movement' : 'movements'}
        </span>
      </div>
    </div>
  )
}
