import { type FormEvent, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { UserRoleBadge } from '@/components/users/UserRoleBadge'
import { getDeactivationBlockReason } from '@/hooks/useUsersData'
import { ApiError } from '@/services/apiClient'
import type { ManagedUser } from '@/types/users'

export interface UserStatusDialogProps {
  open: boolean
  user: ManagedUser | null
  currentUserId?: string
  activeAdmins: number
  onOpenChange: (open: boolean) => void
  onConfirm: (user: ManagedUser, nextIsActive: boolean) => Promise<void>
}

function UserStatusForm({
  user,
  currentUserId,
  activeAdmins,
  onCancel,
  onConfirm,
}: {
  user: ManagedUser
  currentUserId?: string
  activeAdmins: number
  onCancel: () => void
  onConfirm: (user: ManagedUser, nextIsActive: boolean) => Promise<void>
}) {
  const nextIsActive = !user.is_active
  const blockReason = !nextIsActive
    ? getDeactivationBlockReason(user, currentUserId, activeAdmins)
    : null

  const [errorMessage, setErrorMessage] = useState<string | null>(blockReason)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (blockReason) {
      setErrorMessage(blockReason)
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onConfirm(user, nextIsActive)
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to update account status. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Account</span>
          <span className="font-medium text-foreground">{user.username}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Role</span>
          <UserRoleBadge role={user.role} />
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        {nextIsActive
          ? 'Restoring this account will re-enable sign-in access with its existing role.'
          : 'Deactivating this account blocks future sign-ins while preserving the user record and all pallet movement audit history.'}
      </p>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant={nextIsActive ? 'default' : 'destructive'}
          disabled={isSubmitting || blockReason !== null}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Updating...</span>
            </>
          ) : (
            <span>
              {nextIsActive ? 'Activate Account' : 'Confirm Deactivation'}
            </span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function UserStatusDialog({
  open,
  user,
  currentUserId,
  activeAdmins,
  onOpenChange,
  onConfirm,
}: UserStatusDialogProps) {
  const isDeactivating = Boolean(user?.is_active)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isDeactivating ? 'Deactivate Account' : 'Activate Account'} ·{' '}
            {user?.username ?? ''}
          </DialogTitle>
          <DialogDescription>
            {isDeactivating
              ? 'Confirm that you want to disable access for this operator.'
              : 'Confirm that you want to restore access for this operator.'}
          </DialogDescription>
        </DialogHeader>

        {open && user && (
          <UserStatusForm
            key={`${user.id}-${user.is_active}`}
            user={user}
            currentUserId={currentUserId}
            activeAdmins={activeAdmins}
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
