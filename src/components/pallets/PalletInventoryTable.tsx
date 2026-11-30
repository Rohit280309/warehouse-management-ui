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
  canOperate: boolean
  hasActiveFilters: boolean
  onResetFilters: () => void
  onViewDetails: (pallet: PalletRecord) => void
  onRequestUnload: (pallet: PalletRecord) => void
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
  canOperate,
  hasActiveFilters,
  onResetFilters,
  onViewDetails,
  onRequestUnload,
}: PalletInventoryTableProps) {
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('pallet_number', {
        id: 'pallet_number',
        sortFn: 'alphanumeric',
        header: ({ column }) => (
          <SortButton
            label="Pallet Number"
            sorted={column.getIsSorted()}
            onToggle={() => column.toggleSorting()}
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
              sorted={column.getIsSorted()}
              onToggle={() => column.toggleSorting()}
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
            sorted={column.getIsSorted()}
            onToggle={() => column.toggleSorting()}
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
            sorted={column.getIsSorted()}
            onToggle={() => column.toggleSorting()}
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
    [canOperate, onRequestUnload, onViewDetails]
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

  const pageIndex = table.state.pagination.pageIndex
  const pageSize = table.state.pagination.pageSize
  const totalRows = table.getRowCount()
  const pageCount = Math.max(1, table.getPageCount())
  const startRow = pageIndex * pageSize + 1
  const endRow = Math.min(totalRows, (pageIndex + 1) * pageSize)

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
          {table.getRowModel().rows.map((row) => (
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
              value={pageSize}
              onChange={(event) =>
                table.setPageSize(Number(event.target.value))
              }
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
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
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
