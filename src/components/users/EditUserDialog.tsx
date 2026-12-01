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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getRoleChangeBlockReason } from '@/hooks/useUsersData'
import { ApiError } from '@/services/apiClient'
import type { UserRole } from '@/types/auth'
import type { ManagedUser, UpdateUserPayload } from '@/types/users'

const ROLE_OPTIONS: ReadonlyArray<{ value: UserRole; label: string }> = [
  { value: 'TECHNICIAN', label: 'Technician' },
  { value: 'AUDITOR', label: 'Auditor' },
  { value: 'ADMIN', label: 'Administrator' },
]

export interface EditUserDialogProps {
  open: boolean
  user: ManagedUser | null
  currentUserId?: string
  activeAdmins: number
  onOpenChange: (open: boolean) => void
  onSubmit: (user: ManagedUser, payload: UpdateUserPayload) => Promise<void>
}

function EditUserForm({
  user,
  currentUserId,
  activeAdmins,
  onCancel,
  onSubmit,
}: {
  user: ManagedUser
  currentUserId?: string
  activeAdmins: number
  onCancel: () => void
  onSubmit: (user: ManagedUser, payload: UpdateUserPayload) => Promise<void>
}) {
  const [username, setUsername] = useState(user.username)
  const [email, setEmail] = useState(user.email)
  const [firstName, setFirstName] = useState(user.first_name)
  const [lastName, setLastName] = useState(user.last_name)
  const [role, setRole] = useState<UserRole>(user.role)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const roleLockReason = getRoleChangeBlockReason(
    user,
    'TECHNICIAN',
    currentUserId,
    activeAdmins
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedUsername = username.trim()
    if (!trimmedUsername) {
      setErrorMessage('Username is required.')
      return
    }

    const blockReason = getRoleChangeBlockReason(
      user,
      role,
      currentUserId,
      activeAdmins
    )
    if (blockReason) {
      setErrorMessage(blockReason)
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onSubmit(user, {
        username: trimmedUsername,
        email: email.trim(),
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        role,
      })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to update user details. Please try again.')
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

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-username">Username</Label>
          <Input
            id="edit-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={isSubmitting}
            autoFocus
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-role">Role</Label>
          <select
            id="edit-role"
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            disabled={isSubmitting || roleLockReason !== null}
            className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {roleLockReason && (
        <p className="text-xs text-muted-foreground">{roleLockReason}</p>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="edit-email">Email</Label>
        <Input
          id="edit-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isSubmitting}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="edit-first-name">First Name</Label>
          <Input
            id="edit-first-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="edit-last-name">Last Name</Label>
          <Input
            id="edit-last-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            disabled={isSubmitting}
          />
        </div>
      </div>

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
              <span>Saving...</span>
            </>
          ) : (
            <span>Save Changes</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function EditUserDialog({
  open,
  user,
  currentUserId,
  activeAdmins,
  onOpenChange,
  onSubmit,
}: EditUserDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit User · {user?.username ?? ''}</DialogTitle>
          <DialogDescription>
            Update account profile details and role assignment.
          </DialogDescription>
        </DialogHeader>

        {open && user && (
          <EditUserForm
            key={user.id}
            user={user}
            currentUserId={currentUserId}
            activeAdmins={activeAdmins}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
