import { Label } from '@/components/ui/label'
import type { ShuttleSummary } from '@/types/dashboard'

export interface ShuttleSelectProps {
  id: string
  value: string
  onChange: (value: string) => void
  shuttles: readonly ShuttleSummary[]
  disabled?: boolean
}

export function ShuttleSelect({
  id,
  value,
  onChange,
  shuttles,
  disabled = false,
}: ShuttleSelectProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Shuttle</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="">Auto-assign idle shuttle</option>
        {shuttles.map((shuttle) => (
          <option key={shuttle.id} value={shuttle.identifier}>
            {shuttle.identifier} ({shuttle.status} · {shuttle.battery_percentage}
            %)
          </option>
        ))}
      </select>
    </div>
  )
}
