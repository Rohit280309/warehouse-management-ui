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
  ArrowUpFromLine,
  ChevronLeft,
  ChevronRight,
  Eye,
  Package,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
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
import { formatDateTime } from '@/lib/formatters'
import type { PalletRecord } from '@/types/warehouse'

const palletTableFeatures = tableFeatures({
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
  typeof palletTableFeatures,
  PalletRecord
>()

export interface PalletInventoryTableProps {
  pallets: readonly PalletRecord[]
  totalCount?: number
  page?: number
  pageSize?: number
  ordering?: string
  canOperate: boolean
  hasActiveFilters: boolean
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  onOrderingChange?: (ordering: string) => void
  onResetFilters: () => void
  onViewDetails: (pallet: PalletRecord) => void
  onRequestUnload: (pallet: PalletRecord) => void
}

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

export function PalletInventoryTable({
  pallets,
  totalCount,
  page,
  pageSize,
  ordering,
  canOperate,
  hasActiveFilters,
  onPageChange,
  onPageSizeChange,
  onOrderingChange,
  onResetFilters,
  onViewDetails,
  onRequestUnload,
}: PalletInventoryTableProps) {
  const isServerPaginated = Boolean(onPageChange)
  const isServerSorted = Boolean(onOrderingChange)

  const columns = useMemo(
    () =>
      columnHelper.columns([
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
      columnHelper.accessor('barcode', {
        id: 'barcode',
        header: 'Barcode',
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('product_name', {
        id: 'product_name',
        header: 'Product Name',
        cell: ({ getValue }) => (
          <span className="text-foreground">{getValue()}</span>
        ),
      }),
      columnHelper.accessor('quantity', {
        id: 'quantity',
        header: ({ column }) => (
          <div className="flex justify-end">
            <SortButton
              label="Quantity"
              sorted={getColumnSortDirection(
                'quantity',
                ordering,
                isServerSorted,
                column.getIsSorted()
              )}
              onToggle={() => {
                if (onOrderingChange) {
                  onOrderingChange(
                    ordering === 'quantity' ? '-quantity' : 'quantity'
                  )
                } else {
                  column.toggleSorting()
                }
              }}
            />
          </div>
        ),
        cell: ({ getValue }) => (
          <div className="text-right font-medium text-foreground tabular-nums">
            {getValue()}
          </div>
        ),
      }),
      columnHelper.accessor((row) => row.location_code ?? '', {
        id: 'location_code',
        sortFn: 'alphanumeric',
        header: ({ column }) => (
          <SortButton
            label="Current Location"
            sorted={getColumnSortDirection(
              'location_code',
              ordering,
              isServerSorted,
              column.getIsSorted()
            )}
            onToggle={() => {
              if (onOrderingChange) {
                onOrderingChange(
                  ordering === 'location_code'
                    ? '-location_code'
                    : 'location_code'
                )
              } else {
                column.toggleSorting()
              }
            }}
          />
        ),
        cell: ({ row }) =>
          row.original.location_code ? (
            <span className="font-mono text-xs font-semibold text-foreground">
              {row.original.location_code}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      }),
      columnHelper.accessor('is_in_warehouse', {
        id: 'is_in_warehouse',
        header: 'Storage Status',
        cell: ({ getValue }) =>
          getValue() ? (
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
          ),
      }),
      columnHelper.accessor('created_at', {
        id: 'created_at',
        sortFn: 'datetime',
        header: ({ column }) => (
          <SortButton
            label="Created Date"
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
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => {
          const pallet = row.original
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={(event) => {
                  event.stopPropagation()
                  onViewDetails(pallet)
                }}
              >
                <Eye className="size-3" aria-hidden="true" />
                <span>Details</span>
              </Button>
              {canOperate && pallet.is_in_warehouse && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={(event) => {
                    event.stopPropagation()
                    onRequestUnload(pallet)
                  }}
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <ArrowUpFromLine className="size-3" aria-hidden="true" />
                  <span>Unload</span>
                </Button>
              )}
            </div>
          )
        },
      }),
      ]),
    [canOperate, isServerSorted, onOrderingChange, onRequestUnload, onViewDetails, ordering]
  )

  const table = useTable(
    {
      features: palletTableFeatures,
      data: pallets,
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

  if (pallets.length === 0) {
    return (
      <Card className="border border-border shadow-none ring-0">
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <Package
            className="mb-2.5 size-6 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            {hasActiveFilters
              ? 'No pallets match the current filters'
              : 'No pallets in inventory'}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {hasActiveFilters
              ? 'Try clearing your search query or changing the storage status filter.'
              : 'Load a pallet into an available storage bay to begin tracking inventory.'}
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
          Showing {startRow}–{endRow} of {totalRows} pallets
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="pallet-page-size" className="text-xs">
              Rows per page
            </label>
            <select
              id="pallet-page-size"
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
                  onPageChange(pageIndex)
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
                  onPageChange(pageIndex + 2)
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
