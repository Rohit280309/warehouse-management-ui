import { useState } from 'react'
import { AlertCircle, RefreshCw, UserPlus } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  CreateUserDialog,
  EditUserDialog,
  type RoleFilter,
  ResetPasswordDialog,
  UsersSkeleton,
  UsersTable,
  UserStatusDialog,
  UserSummaryCards,
} from '@/components/users'
import { useAuth } from '@/hooks/useAuth'
import { useUsersData } from '@/hooks/useUsersData'
import { formatDateTime } from '@/lib/formatters'
import type {
  CreateUserPayload,
  ManagedUser,
  UpdateUserPayload,
} from '@/types/users'

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const {
    users,
    summary,
    isLoading,
    isRefreshing,
    error,
    lastUpdatedAt,
    refresh,
    createUser,
    updateUser,
    resetPassword,
    setUserActiveStatus,
  } = useUsersData(currentUser?.id)

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null)
  const [passwordTarget, setPasswordTarget] = useState<ManagedUser | null>(null)
  const [statusTarget, setStatusTarget] = useState<ManagedUser | null>(null)

  async function handleCreateSubmit(payload: CreateUserPayload) {
    const created = await createUser(payload)
    setIsCreateOpen(false)
    toast.success(`User "${created.username}" created`, {
      description: `Assigned role: ${created.role}.`,
    })
  }

  async function handleEditSubmit(
    target: ManagedUser,
    payload: UpdateUserPayload
  ) {
    const updated = await updateUser(target, payload)
    setEditTarget(null)
    toast.success(`User "${updated.username}" updated`)
  }

  async function handleResetPassword(target: ManagedUser, password: string) {
    await resetPassword(target.id, password)
    setPasswordTarget(null)
    toast.success(`Password updated for "${target.username}"`)
  }

  async function handleStatusConfirm(
    target: ManagedUser,
    nextIsActive: boolean
  ) {
    const updated = await setUserActiveStatus(target, nextIsActive)
    setStatusTarget(null)
    toast.success(
      nextIsActive
        ? `Account "${updated.username}" activated`
        : `Account "${updated.username}" deactivated`
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage operator accounts, role assignments, password resets, and account status."
        actions={
          <>
            {lastUpdatedAt && (
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Updated {formatDateTime(lastUpdatedAt)}
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refresh}
              disabled={isLoading || isRefreshing}
            >
              <RefreshCw
                className={isRefreshing ? 'size-3.5 animate-spin' : 'size-3.5'}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setIsCreateOpen(true)}
              disabled={isLoading}
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              <span>Create User</span>
            </Button>
          </>
        }
      />

      {error && users.length > 0 && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <UsersSkeleton />
      ) : error && users.length === 0 ? (
        <Card className="border border-border shadow-none ring-0">
          <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  Unable to load user accounts
                </h2>
                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
            <Button type="button" onClick={refresh}>
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <UserSummaryCards summary={summary} />

          <UsersTable
            users={users}
            summary={summary}
            currentUserId={currentUser?.id}
            roleFilter={roleFilter}
            searchQuery={searchQuery}
            onRoleFilterChange={setRoleFilter}
            onSearchQueryChange={setSearchQuery}
            onEditUser={(target) => setEditTarget(target)}
            onResetPassword={(target) => setPasswordTarget(target)}
            onToggleStatus={(target) => setStatusTarget(target)}
          />
        </div>
      )}

      <CreateUserDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSubmit={handleCreateSubmit}
      />

      <EditUserDialog
        open={editTarget !== null}
        user={editTarget}
        currentUserId={currentUser?.id}
        activeAdmins={summary.activeAdmins}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null)
        }}
        onSubmit={handleEditSubmit}
      />

      <ResetPasswordDialog
        open={passwordTarget !== null}
        user={passwordTarget}
        onOpenChange={(open) => {
          if (!open) setPasswordTarget(null)
        }}
        onSubmit={handleResetPassword}
      />

      <UserStatusDialog
        open={statusTarget !== null}
        user={statusTarget}
        currentUserId={currentUser?.id}
        activeAdmins={summary.activeAdmins}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null)
        }}
        onConfirm={handleStatusConfirm}
      />
    </div>
  )
}
