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
import { Label } from '@/components/ui/label'
import { ApiError } from '@/services/apiClient'
import type { ShuttleStatus, ShuttleSummary } from '@/types/dashboard'
import type { UpdateShuttleStatusPayload } from '@/types/shuttle'

const SHUTTLE_STATUS_OPTIONS: ReadonlyArray<{
  value: ShuttleStatus
  label: string
}> = [
  { value: 'IDLE', label: 'Idle' },
  { value: 'BUSY', label: 'Busy' },
  { value: 'OFFLINE', label: 'Offline' },
]

export interface UpdateShuttleStatusDialogProps {
  open: boolean
  shuttle: ShuttleSummary | null
  onOpenChange: (open: boolean) => void
  onSubmit: (id: string, payload: UpdateShuttleStatusPayload) => Promise<void>
}

function UpdateStatusForm({
  shuttle,
  onCancel,
  onSubmit,
}: {
  shuttle: ShuttleSummary
  onCancel: () => void
  onSubmit: (id: string, payload: UpdateShuttleStatusPayload) => Promise<void>
}) {
  const [status, setStatus] = useState<ShuttleStatus>(shuttle.status)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onSubmit(shuttle.id, { status })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to update shuttle status. Please try again.')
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

      <div className="space-y-1.5">
        <Label htmlFor="shuttle-status-select">Operational Status</Label>
        <select
          id="shuttle-status-select"
          value={status}
          onChange={(event) => setStatus(event.target.value as ShuttleStatus)}
          disabled={isSubmitting}
          className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {SHUTTLE_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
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
              <span>Updating...</span>
            </>
          ) : (
            <span>Save Status</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function UpdateShuttleStatusDialog({
  open,
  shuttle,
  onOpenChange,
  onSubmit,
}: UpdateShuttleStatusDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            Update Status · {shuttle?.identifier ?? ''}
          </DialogTitle>
          <DialogDescription>
            Change the operational availability state for this shuttle.
          </DialogDescription>
        </DialogHeader>

        {open && shuttle && (
          <UpdateStatusForm
            key={`${shuttle.id}-${shuttle.status}`}
            shuttle={shuttle}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
