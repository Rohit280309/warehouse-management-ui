import { Activity, CheckCircle2, Cpu, PowerOff } from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import type { ShuttleFleetSummary } from '@/types/shuttle'

export interface ShuttleSummaryCardsProps {
  summary: ShuttleFleetSummary
}

export function ShuttleSummaryCards({ summary }: ShuttleSummaryCardsProps) {
  return (
    <section
      aria-label="Shuttle fleet summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCard
        title="Total Shuttles"
        value={summary.total}
        subtitle="Registered fleet units"
        icon={Cpu}
      />
      <KpiCard
        title="Idle"
        value={summary.idle}
        subtitle="Ready for dispatch"
        icon={CheckCircle2}
      />
      <KpiCard
        title="Busy"
        value={summary.busy}
        subtitle="Executing pallet transfers"
        icon={Activity}
      />
      <KpiCard
        title="Offline"
        value={summary.offline}
        subtitle="Unavailable for dispatch"
        icon={PowerOff}
      />
    </section>
  )
}
