import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  History,
} from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import type { MovementHistorySummary } from '@/hooks/useMovementHistoryData'

export interface MovementSummaryCardsProps {
  summary: MovementHistorySummary
}

export function MovementSummaryCards({ summary }: MovementSummaryCardsProps) {
  return (
    <section
      aria-label="Movement history summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCard
        title="Total Movements"
        value={summary.total}
        subtitle="Recorded audit events"
        icon={History}
      />
      <KpiCard
        title="LOAD Operations"
        value={summary.loadCount}
        subtitle="Inbound A1 to storage bays"
        icon={ArrowDownToLine}
      />
      <KpiCard
        title="UNLOAD Operations"
        value={summary.unloadCount}
        subtitle="Outbound storage to A1"
        icon={ArrowUpFromLine}
      />
      <KpiCard
        title="Today's Movements"
        value={summary.todayCount}
        subtitle="Events recorded today"
        icon={CalendarClock}
      />
    </section>
  )
}
