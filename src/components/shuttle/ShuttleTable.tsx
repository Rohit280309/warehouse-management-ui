import { useMemo } from 'react'
import {
  createColumnHelper,
  createSortedRowModel,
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
  BatteryCharging,
  Cpu,
  Eye,
  SlidersHorizontal,
} from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lib/formatters'
import type { ShuttleSummary } from '@/types/dashboard'

const shuttleTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    datetime: sortFn_datetime,
  },
})

const columnHelper = createColumnHelper<
  typeof shuttleTableFeatures,
  ShuttleSummary
>()

export interface ShuttleTableProps {
  shuttles: readonly ShuttleSummary[]
  canManage: boolean
  onViewDetails: (shuttle: ShuttleSummary) => void
  onEditStatus: (shuttle: ShuttleSummary) => void
  onEditBattery: (shuttle: ShuttleSummary) => void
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

export function ShuttleTable({
  shuttles,
  canManage,
  onViewDetails,
  onEditStatus,
  onEditBattery,
}: ShuttleTableProps) {
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('identifier', {
          id: 'identifier',
          sortFn: 'alphanumeric',
          header: ({ column }) => (
            <SortButton
              label="Identifier"
              sorted={column.getIsSorted()}
              onToggle={() => column.toggleSorting()}
            />
          ),
          cell: ({ getValue }) => (
            <span className="font-mono text-sm font-semibold text-foreground">
              {getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('status', {
          id: 'status',
          header: 'Status',
          cell: ({ getValue }) => <StatusBadge status={getValue()} />,
        }),
        columnHelper.accessor('battery_percentage', {
          id: 'battery_percentage',
          header: ({ column }) => (
            <SortButton
              label="Battery"
              sorted={column.getIsSorted()}
              onToggle={() => column.toggleSorting()}
            />
          ),
          cell: ({ row }) => {
            const pct = row.original.battery_percentage
            return (
              <div className="flex min-w-36 items-center gap-3">
                <Progress
                  value={pct}
                  aria-label={`${row.original.identifier} battery level`}
                  className="h-2 w-24"
                />
                <span className="text-xs font-medium text-foreground tabular-nums">
                  {pct}%
                </span>
              </div>
            )
          },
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
        columnHelper.accessor('updated_at', {
          id: 'updated_at',
          sortFn: 'datetime',
          header: ({ column }) => (
            <SortButton
              label="Last Updated"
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
            const shuttle = row.original
            return (
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={(event) => {
                    event.stopPropagation()
                    onViewDetails(shuttle)
                  }}
                >
                  <Eye className="size-3" aria-hidden="true" />
                  <span>Details</span>
                </Button>
                {canManage && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={(event) => {
                        event.stopPropagation()
                        onEditStatus(shuttle)
                      }}
                    >
                      <SlidersHorizontal
                        className="size-3"
                        aria-hidden="true"
                      />
                      <span>Status</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={(event) => {
                        event.stopPropagation()
                        onEditBattery(shuttle)
                      }}
                    >
                      <BatteryCharging className="size-3" aria-hidden="true" />
                      <span>Battery</span>
                    </Button>
                  </>
                )}
              </div>
            )
          },
        }),
      ]),
    [canManage, onEditBattery, onEditStatus, onViewDetails]
  )

  const table = useTable(
    {
      features: shuttleTableFeatures,
      data: shuttles,
      columns,
      initialState: {
        sorting: [{ id: 'identifier', desc: false }],
      },
    },
    (state) => ({
      sorting: state.sorting,
    })
  )

  if (shuttles.length === 0) {
    return (
      <Card className="border border-border shadow-none ring-0">
        <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <Cpu
            className="mb-2.5 size-6 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            No shuttles registered
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Shuttle units will appear here once configured in the facility
            backend.
          </p>
        </CardContent>
      </Card>
    )
  }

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
    </Card>
  )
}
