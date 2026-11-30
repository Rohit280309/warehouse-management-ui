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
import { ApiError } from '@/services/apiClient'
import type { ShuttleSummary } from '@/types/dashboard'
import type { UpdateShuttleBatteryPayload } from '@/types/shuttle'

export interface UpdateShuttleBatteryDialogProps {
  open: boolean
  shuttle: ShuttleSummary | null
  onOpenChange: (open: boolean) => void
  onSubmit: (
    id: string,
    payload: UpdateShuttleBatteryPayload
  ) => Promise<void>
}

function UpdateBatteryForm({
  shuttle,
  onCancel,
  onSubmit,
}: {
  shuttle: ShuttleSummary
  onCancel: () => void
  onSubmit: (
    id: string,
    payload: UpdateShuttleBatteryPayload
  ) => Promise<void>
}) {
  const [battery, setBattery] = useState(String(shuttle.battery_percentage))
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = Number(battery)
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100) {
      setErrorMessage(
        'Battery percentage must be a whole number between 0 and 100.'
      )
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onSubmit(shuttle.id, { battery_percentage: parsed })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to update battery level. Please try again.')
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

      <div className="space-y-1.5">
        <Label htmlFor="shuttle-battery-input">Battery Percentage (0–100)</Label>
        <Input
          id="shuttle-battery-input"
          type="number"
          min={0}
          max={100}
          step={1}
          value={battery}
          onChange={(event) => setBattery(event.target.value)}
          disabled={isSubmitting}
          autoFocus
          required
        />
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
            <span>Save Battery</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function UpdateShuttleBatteryDialog({
  open,
  shuttle,
  onOpenChange,
  onSubmit,
}: UpdateShuttleBatteryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            Update Battery · {shuttle?.identifier ?? ''}
          </DialogTitle>
          <DialogDescription>
            Record the current battery charge percentage for this shuttle.
          </DialogDescription>
        </DialogHeader>

        {open && shuttle && (
          <UpdateBatteryForm
            key={`${shuttle.id}-${shuttle.battery_percentage}`}
            shuttle={shuttle}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
