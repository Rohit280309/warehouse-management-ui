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
  KeyRound,
  Pencil,
  Search,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react'
import { cn } from 'cn'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  UserActiveBadge,
  UserRoleBadge,
} from '@/components/users/UserRoleBadge'
import { getDeactivationBlockReason } from '@/hooks/useUsersData'
import { formatDateTime } from '@/lib/formatters'
import type { UserRole } from '@/types/auth'
import type { ManagedUser, UserFleetSummary } from '@/types/users'

export type RoleFilter = 'ALL' | UserRole

const userTableFeatures = tableFeatures({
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
  typeof userTableFeatures,
  ManagedUser
>()

const ROLE_FILTER_OPTIONS: ReadonlyArray<{
  value: RoleFilter
  label: string
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'ADMIN', label: 'Admin' },
  { value: 'TECHNICIAN', label: 'Technician' },
  { value: 'AUDITOR', label: 'Auditor' },
]

export interface UsersTableProps {
  users: readonly ManagedUser[]
  summary: UserFleetSummary
  currentUserId?: string
  roleFilter: RoleFilter
  searchQuery: string
  onRoleFilterChange: (filter: RoleFilter) => void
  onSearchQueryChange: (value: string) => void
  onEditUser: (user: ManagedUser) => void
  onResetPassword: (user: ManagedUser) => void
  onToggleStatus: (user: ManagedUser) => void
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

export function UsersTable({
  users,
  summary,
  currentUserId,
  roleFilter,
  searchQuery,
  onRoleFilterChange,
  onSearchQueryChange,
  onEditUser,
  onResetPassword,
  onToggleStatus,
}: UsersTableProps) {
  const counts: Record<RoleFilter, number> = {
    ALL: summary.total,
    ADMIN: summary.admins,
    TECHNICIAN: summary.technicians,
    AUDITOR: summary.auditors,
  }

  const filteredUsers = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase()
    return users.filter((user) => {
      if (roleFilter !== 'ALL' && user.role !== roleFilter) {
        return false
      }
      if (!normalized) {
        return true
      }
      const haystack = [
        user.username,
        user.email,
        user.first_name,
        user.last_name,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalized)
    })
  }, [users, roleFilter, searchQuery])

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('username', {
          id: 'username',
          sortFn: 'alphanumeric',
          header: ({ column }) => (
            <SortButton
              label="Username"
              sorted={column.getIsSorted()}
              onToggle={() => column.toggleSorting()}
            />
          ),
          cell: ({ row }) => {
            const target = row.original
            const fullName = `${target.first_name} ${target.last_name}`.trim()
            const isSelf = Boolean(currentUserId && target.id === currentUserId)

            return (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-foreground">
                    {target.username}
                  </span>
                  {isSelf && (
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                      You
                    </Badge>
                  )}
                </div>
                {fullName && (
                  <div className="text-xs text-muted-foreground">{fullName}</div>
                )}
              </div>
            )
          },
        }),
        columnHelper.accessor('email', {
          id: 'email',
          header: 'Email',
          cell: ({ getValue }) => (
            <span className="text-muted-foreground">{getValue() || '—'}</span>
          ),
        }),
        columnHelper.accessor('role', {
          id: 'role',
          header: 'Role',
          cell: ({ getValue }) => <UserRoleBadge role={getValue()} />,
        }),
        columnHelper.accessor('is_active', {
          id: 'is_active',
          header: 'Status',
          cell: ({ getValue }) => <UserActiveBadge isActive={getValue()} />,
        }),
        columnHelper.accessor('date_joined', {
          id: 'date_joined',
          sortFn: 'datetime',
          header: ({ column }) => (
            <SortButton
              label="Date Joined"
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
            const target = row.original
            const blockReason = getDeactivationBlockReason(
              target,
              currentUserId,
              summary.activeAdmins
            )

            const statusButton = (
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid={`user-status-button-${target.username}`}
                disabled={target.is_active && blockReason !== null}
                onClick={() => onToggleStatus(target)}
                className={
                  target.is_active
                    ? 'border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive disabled:border-border disabled:text-muted-foreground'
                    : ''
                }
              >
                {target.is_active ? (
                  <>
                    <UserX className="size-3" aria-hidden="true" />
                    <span>Deactivate</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="size-3" aria-hidden="true" />
                    <span>Activate</span>
                  </>
                )}
              </Button>
            )

            return (
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  data-testid={`user-edit-button-${target.username}`}
                  onClick={() => onEditUser(target)}
                >
                  <Pencil className="size-3" aria-hidden="true" />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  data-testid={`user-password-button-${target.username}`}
                  onClick={() => onResetPassword(target)}
                >
                  <KeyRound className="size-3" aria-hidden="true" />
                  <span>Password</span>
                </Button>
                {blockReason ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0}>{statusButton}</span>
                    </TooltipTrigger>
                    <TooltipContent side="top">{blockReason}</TooltipContent>
                  </Tooltip>
                ) : (
                  statusButton
                )}
              </div>
            )
          },
        }),
      ]),
    [
      currentUserId,
      onEditUser,
      onResetPassword,
      onToggleStatus,
      summary.activeAdmins,
    ]
  )

  const table = useTable(
    {
      features: userTableFeatures,
      data: filteredUsers,
      columns,
      initialState: {
        sorting: [{ id: 'date_joined', desc: true }],
        pagination: { pageIndex: 0, pageSize: 10 },
      },
    },
    (state) => ({
      sorting: state.sorting,
      pagination: state.pagination,
    })
  )

  const hasActiveFilters =
    roleFilter !== 'ALL' || searchQuery.trim().length > 0

  const pageIndex = table.state.pagination.pageIndex
  const pageSize = table.state.pagination.pageSize
  const totalRows = table.getRowCount()
  const pageCount = Math.max(1, table.getPageCount())
  const startRow = totalRows > 0 ? pageIndex * pageSize + 1 : 0
  const endRow = Math.min(totalRows, (pageIndex + 1) * pageSize)

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter users by role"
          className="flex flex-wrap items-center gap-1.5"
        >
          {ROLE_FILTER_OPTIONS.map((option) => {
            const active = roleFilter === option.value
            return (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={active ? 'default' : 'outline'}
                onClick={() => onRoleFilterChange(option.value)}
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
              value={searchQuery}
              onChange={(event) => onSearchQueryChange(event.target.value)}
              placeholder="Search username, email, name..."
              aria-label="Search users"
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
                onRoleFilterChange('ALL')
                onSearchQueryChange('')
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {filteredUsers.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <Users
              className="mb-2.5 size-6 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              {hasActiveFilters
                ? 'No users match the current filters'
                : 'No user accounts found'}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {hasActiveFilters
                ? 'Adjust the role filter or search query to locate an account.'
                : 'Create an administrator, technician, or auditor account to get started.'}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onRoleFilterChange('ALL')
                  onSearchQueryChange('')
                }}
                className="mt-4"
              >
                Reset filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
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
                  data-testid={`user-row-${row.original.username}`}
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
              Showing {startRow}–{endRow} of {totalRows} users
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="users-page-size" className="text-xs">
                  Rows per page
                </label>
                <select
                  id="users-page-size"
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
      )}
    </div>
  )
}
