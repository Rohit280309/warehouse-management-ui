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
import { ShuttleSelect } from '@/components/warehouse/ShuttleSelect'
import { ApiError } from '@/services/apiClient'
import type { ShuttleSummary } from '@/types/dashboard'
import type { LoadPalletPayload } from '@/types/warehouse'

export interface LoadPalletDialogProps {
  open: boolean
  locationCode: string | null
  shuttles: readonly ShuttleSummary[]
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: LoadPalletPayload) => Promise<void>
}

interface LoadPalletFormProps {
  locationCode: string
  shuttles: readonly ShuttleSummary[]
  onCancel: () => void
  onSubmit: (payload: LoadPalletPayload) => Promise<void>
}

function LoadPalletForm({
  locationCode,
  shuttles,
  onCancel,
  onSubmit,
}: LoadPalletFormProps) {
  const [palletNumber, setPalletNumber] = useState('')
  const [barcode, setBarcode] = useState('')
  const [productName, setProductName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [shuttleIdentifier, setShuttleIdentifier] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedNumber = palletNumber.trim()
    const trimmedBarcode = barcode.trim()
    const trimmedProduct = productName.trim()
    const parsedQuantity = Number.parseInt(quantity, 10)

    if (!trimmedNumber || !trimmedBarcode || !trimmedProduct) {
      setErrorMessage(
        'Pallet number, barcode, and product name are all required.'
      )
      return
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
      setErrorMessage('Quantity must be a whole number of at least 1.')
      return
    }

    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await onSubmit({
        pallet_number: trimmedNumber,
        barcode: trimmedBarcode,
        product_name: trimmedProduct,
        quantity: parsedQuantity,
        location_code: locationCode,
        shuttle_identifier: shuttleIdentifier || null,
      })
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage('Unable to load pallet. Please try again.')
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
          <Label htmlFor="load-pallet-number">Pallet Number</Label>
          <Input
            id="load-pallet-number"
            value={palletNumber}
            onChange={(event) => setPalletNumber(event.target.value)}
            placeholder="e.g. PLT-003"
            disabled={isSubmitting}
            autoFocus
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="load-barcode">Barcode</Label>
          <Input
            id="load-barcode"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            placeholder="e.g. BAR003"
            disabled={isSubmitting}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="load-product-name">Product Name</Label>
        <Input
          id="load-product-name"
          value={productName}
          onChange={(event) => setProductName(event.target.value)}
          placeholder="e.g. Industrial Bearings"
          disabled={isSubmitting}
          required
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="load-quantity">Quantity</Label>
          <Input
            id="load-quantity"
            type="number"
            min={1}
            step={1}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <ShuttleSelect
          id="load-shuttle"
          value={shuttleIdentifier}
          onChange={setShuttleIdentifier}
          shuttles={shuttles}
          disabled={isSubmitting}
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
              <span>Loading pallet...</span>
            </>
          ) : (
            <span>Confirm Load</span>
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function LoadPalletDialog({
  open,
  locationCode,
  shuttles,
  onOpenChange,
  onSubmit,
}: LoadPalletDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Load Pallet into {locationCode}</DialogTitle>
          <DialogDescription>
            Dispatches a pallet from transfer point A1 into storage bay{' '}
            <span className="font-mono font-medium">{locationCode}</span>.
          </DialogDescription>
        </DialogHeader>

        {locationCode && (
          <LoadPalletForm
            key={locationCode}
            locationCode={locationCode}
            shuttles={shuttles}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
