import { useMemo } from 'react'
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_datetime,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  History,
} from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime, formatMovementReference } from '@/lib/formatters'
import type { PalletMovement } from '@/types/dashboard'

const movementTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
  },
})

const columnHelper = createColumnHelper<
  typeof movementTableFeatures,
  PalletMovement
>()

function getColumnSortDirection(
  columnId: string,
  ordering: string | undefined,
  isServerSorted: boolean,
  clientSorted: false | 'asc' | 'desc'
): false | 'asc' | 'desc' {
  if (!isServerSorted) {
    return clientSorted
  }
  if (ordering === columnId) {
    return 'asc'
  }
  if (ordering === `-${columnId}`) {
    return 'desc'
  }
  return false
}

export interface MovementHistoryTableProps {
  movements: readonly PalletMovement[]
  totalCount?: number
  page?: number
  pageSize?: number
  ordering?: string
  hasActiveFilters: boolean
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  onOrderingChange?: (ordering: string) => void
  onResetFilters: () => void
  onViewDetails: (movement: PalletMovement) => void
}

function SortButton({
  label,
  sorted,
  onToggle,
}: {
  label: string
  sorted: false | 'asc' | 'desc'
  onToggle: () => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onToggle}
      className="-ml-2 h-8 gap-1 px-2 font-medium text-foreground hover:bg-muted"
    >
      <span>{label}</span>
      {sorted === 'asc' ? (
        <ArrowUp className="size-3.5 text-primary" aria-hidden="true" />
      ) : sorted === 'desc' ? (
        <ArrowDown className="size-3.5 text-primary" aria-hidden="true" />
      ) : (
        <ArrowUpDown
          className="size-3.5 text-muted-foreground"
          aria-hidden="true"
        />
      )}
    </Button>
  )
}

export function MovementHistoryTable({
  movements,
  totalCount,
  page,
  pageSize,
  ordering,
  hasActiveFilters,
  onPageChange,
  onPageSizeChange,
  onOrderingChange,
  onResetFilters,
  onViewDetails,
}: MovementHistoryTableProps) {
  const isServerPaginated = onPageChange !== undefined
  const isServerSorted = onOrderingChange !== undefined
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('id', {
          id: 'reference',
          header: 'Reference',
          cell: ({ getValue }) => (
            <span className="font-mono text-xs font-medium text-muted-foreground">
              {formatMovementReference(getValue())}
            </span>
          ),
        }),
        columnHelper.accessor('pallet_number', {
          id: 'pallet_number',
          sortFn: 'alphanumeric',
          header: ({ column }) => (
            <SortButton
              label="Pallet Number"
              sorted={getColumnSortDirection(
                'pallet_number',
                ordering,
                isServerSorted,
                column.getIsSorted()
              )}
              onToggle={() => {
                if (onOrderingChange) {
                  onOrderingChange(
                    ordering === 'pallet_number'
                      ? '-pallet_number'
                      : 'pallet_number'
                  )
                } else {
                  column.toggleSorting()
                }
              }}
            />
          ),
          cell: ({ getValue }) => (
            <span className="font-medium text-foreground">{getValue()}</span>
          ),
        }),
        columnHelper.accessor('operation', {
          id: 'operation',
          header: 'Operation',
          cell: ({ getValue }) => <StatusBadge status={getValue()} />,
        }),
        columnHelper.accessor('source_location_code', {
          id: 'source_location_code',
          header: 'Source',
          cell: ({ getValue }) => (
            <span className="font-mono text-xs font-semibold text-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('destination_location_code', {
          id: 'destination_location_code',
          header: 'Destination',
          cell: ({ getValue }) => (
            <span className="font-mono text-xs font-semibold text-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('shuttle_identifier', {
          id: 'shuttle_identifier',
          sortFn: 'alphanumeric',
          header: ({ column }) => (
            <SortButton
              label="Shuttle"
              sorted={getColumnSortDirection(
                'shuttle_identifier',
                ordering,
                isServerSorted,
                column.getIsSorted()
              )}
              onToggle={() => {
                if (onOrderingChange) {
                  onOrderingChange(
                    ordering === 'shuttle_identifier'
                      ? '-shuttle_identifier'
                      : 'shuttle_identifier'
                  )
                } else {
                  column.toggleSorting()
                }
              }}
            />
          ),
          cell: ({ getValue }) => (
            <span className="font-mono text-xs text-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('performed_by_username', {
          id: 'performed_by_username',
          sortFn: 'alphanumeric',
          header: ({ column }) => (
            <SortButton
              label="Performed By"
              sorted={getColumnSortDirection(
                'performed_by_username',
                ordering,
                isServerSorted,
                column.getIsSorted()
              )}
              onToggle={() => {
                if (onOrderingChange) {
                  onOrderingChange(
                    ordering === 'performed_by_username'
                      ? '-performed_by_username'
                      : 'performed_by_username'
                  )
                } else {
                  column.toggleSorting()
                }
              }}
            />
          ),
          cell: ({ getValue }) => (
            <span className="text-muted-foreground">{getValue()}</span>
          ),
        }),
        columnHelper.accessor('created_at', {
          id: 'created_at',
          sortFn: 'datetime',
          header: ({ column }) => (
            <SortButton
              label="Timestamp"
              sorted={getColumnSortDirection(
                'created_at',
                ordering,
                isServerSorted,
                column.getIsSorted()
              )}
              onToggle={() => {
                if (onOrderingChange) {
                  onOrderingChange(
                    ordering === 'created_at' ? '-created_at' : 'created_at'
                  )
                } else {
                  column.toggleSorting()
                }
              }}
            />
          ),
          cell: ({ getValue }) => (
            <span className="text-muted-foreground tabular-nums">
              {formatDateTime(getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: 'actions',
          header: () => <div className="text-right">Details</div>,
          cell: ({ row }) => (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={(event) => {
                  event.stopPropagation()
                  onViewDetails(row.original)
                }}
              >
                <Eye className="size-3" aria-hidden="true" />
                <span>View</span>
              </Button>
            </div>
          ),
        }),
      ]),
    [isServerSorted, onOrderingChange, onViewDetails, ordering]
  )

  const table = useTable(
    {
      features: movementTableFeatures,
      data: movements,
      columns,
      initialState: {
        sorting: [{ id: 'created_at', desc: true }],
        pagination: { pageIndex: 0, pageSize: 10 },
      },
    },
    (state) => ({
      sorting: state.sorting,
      pagination: state.pagination,
    })
  )

  if (movements.length === 0) {
    return (
      <Card className="border border-border shadow-none ring-0">
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <History
            className="mb-2.5 size-6 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            {hasActiveFilters
              ? 'No movements match the selected filters'
              : 'No pallet movements recorded'}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {hasActiveFilters
              ? 'Adjust your operation, pallet, shuttle, operator, or date filters to view matching records.'
              : 'Load and unload audit records will appear here once pallet transfers occur.'}
          </p>
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="mt-4"
            >
              Reset filters
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  const pageIndex = isServerPaginated
    ? Math.max(0, (page ?? 1) - 1)
    : table.state.pagination.pageIndex
  const effectivePageSize = isServerPaginated
    ? (pageSize ?? 10)
    : table.state.pagination.pageSize
  const totalRows = totalCount ?? table.getRowCount()
  const pageCount = Math.max(
    1,
    isServerPaginated
      ? Math.ceil(totalRows / effectivePageSize)
      : table.getPageCount()
  )
  const canPreviousPage = isServerPaginated
    ? pageIndex > 0
    : table.getCanPreviousPage()
  const canNextPage = isServerPaginated
    ? pageIndex + 1 < pageCount
    : table.getCanNextPage()
  const startRow = totalRows > 0 ? pageIndex * effectivePageSize + 1 : 0
  const endRow = Math.min(totalRows, (pageIndex + 1) * effectivePageSize)
  const displayedRows = isServerPaginated
    ? table.getCoreRowModel().rows
    : table.getRowModel().rows

  return (
    <Card className="border border-border py-0 shadow-none ring-0">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id} className="px-4">
                  {header.isPlaceholder ? null : (
                    <table.FlexRender header={header} />
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {displayedRows.map((row) => (
            <TableRow
              key={row.id}
              onClick={() => onViewDetails(row.original)}
              className="cursor-pointer"
            >
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className="px-4 py-3">
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="tabular-nums">
          Showing {startRow}–{endRow} of {totalRows} movements
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="movement-page-size" className="text-xs">
              Rows per page
            </label>
            <select
              id="movement-page-size"
              value={effectivePageSize}
              onChange={(event) => {
                const nextSize = Number(event.target.value)
                if (onPageSizeChange) {
                  onPageSizeChange(nextSize)
                } else {
                  table.setPageSize(nextSize)
                }
              }}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="tabular-nums">
              Page {pageIndex + 1} of {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              onClick={() => {
                if (onPageChange) {
                  onPageChange(Math.max(1, pageIndex))
                } else {
                  table.previousPage()
                }
              }}
              disabled={!canPreviousPage}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              onClick={() => {
                if (onPageChange) {
                  onPageChange(Math.min(pageCount, pageIndex + 2))
                } else {
                  table.nextPage()
                }
              }}
              disabled={!canNextPage}
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}
