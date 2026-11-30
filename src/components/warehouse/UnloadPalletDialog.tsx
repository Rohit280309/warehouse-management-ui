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
import { ShuttleSelect } from '@/components/warehouse/ShuttleSelect'
import { ApiError } from '@/services/apiClient'
import type { ShuttleSummary } from '@/types/dashboard'
import type { UnloadPalletPayload, WarehouseLocation } from '@/types/warehouse'

export interface UnloadPalletDialogProps {
  open: boolean
  location: WarehouseLocation | null
  shuttles: readonly ShuttleSummary[]
  onOpenChange: (open: boolean) => void
  onConfirm: (payload: UnloadPalletPayload) => Promise<void>
}

interface UnloadPalletFormProps {
  location: WarehouseLocation
  shuttles: readonly ShuttleSummary[]
  onCancel: () => void
  onConfirm: (payload: UnloadPalletPayload) => Promise<void>
}

function UnloadPalletForm({
  location,
  shuttles,
  onCancel,
  onConfirm,
}: UnloadPalletFormProps) {
  const [shuttleIdentifier, setShuttleIdentifier] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onConfirm({
        location_code: location.code,
        pallet_id: location.pallet?.id ?? null,
        shuttle_identifier: shuttleIdentifier || null,
      })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to unload pallet. Please try again.')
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

      {location.pallet && (
        <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Pallet Number</span>
            <span className="font-medium text-foreground">
              {location.pallet.pallet_number}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Barcode</span>
            <span className="font-medium text-foreground">
              {location.pallet.barcode}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Product</span>
            <span className="font-medium text-foreground">
              {location.pallet.product_name}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-muted-foreground">Quantity</span>
            <span className="font-medium text-foreground">
              {location.pallet.quantity}
            </span>
          </div>
        </div>
      )}

      <ShuttleSelect
        id="unload-shuttle"
        value={shuttleIdentifier}
        onChange={setShuttleIdentifier}
        shuttles={shuttles}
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
        <Button type="submit" variant="destructive" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Unloading...</span>
            </>
          ) : (
            <span>Confirm Unload</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function UnloadPalletDialog({
  open,
  location,
  shuttles,
  onOpenChange,
  onConfirm,
}: UnloadPalletDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unload Pallet from {location?.code}</DialogTitle>
          <DialogDescription>
            Returns the stored pallet from bay{' '}
            <span className="font-mono font-medium">{location?.code}</span> to
            transfer point A1 and records an unload movement.
          </DialogDescription>
        </DialogHeader>

        {location && (
          <UnloadPalletForm
            key={`${location.code}-${location.pallet?.id ?? 'empty'}`}
            location={location}
            shuttles={shuttles}
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
