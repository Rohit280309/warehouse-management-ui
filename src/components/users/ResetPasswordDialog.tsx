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
import { PasswordField } from '@/components/users/PasswordField'
import { ApiError } from '@/services/apiClient'
import type { ManagedUser } from '@/types/users'

export interface ResetPasswordDialogProps {
  open: boolean
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
  onSubmit: (user: ManagedUser, password: string) => Promise<void>
}

function ResetPasswordForm({
  user,
  onCancel,
  onSubmit,
}: {
  user: ManagedUser
  onCancel: () => void
  onSubmit: (user: ManagedUser, password: string) => Promise<void>
}) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (password.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onSubmit(user, password)
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to reset password. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <PasswordField
        id="reset-new-password"
        label="New Password"
        value={password}
        onChange={setPassword}
        disabled={isSubmitting}
        autoFocus
      />

      <PasswordField
        id="reset-confirm-password"
        label="Confirm New Password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        placeholder="Re-enter new password"
        disabled={isSubmitting}
      />

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Updating...</span>
            </>
          ) : (
            <span>Reset Password</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ResetPasswordDialog({
  open,
  user,
  onOpenChange,
  onSubmit,
}: ResetPasswordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Reset Password · {user?.username ?? ''}</DialogTitle>
          <DialogDescription>
            Set a new password for this account. Existing credentials will be
            replaced immediately.
          </DialogDescription>
        </DialogHeader>

        {open && user && (
          <ResetPasswordForm
            key={user.id}
            user={user}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
