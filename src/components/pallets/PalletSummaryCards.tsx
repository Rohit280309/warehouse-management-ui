import { ArrowUpFromLine, Boxes, Layers3, PackageCheck } from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import type { PalletInventorySummary } from '@/hooks/usePalletsData'

export interface PalletSummaryCardsProps {
  summary: PalletInventorySummary
}

export function PalletSummaryCards({ summary }: PalletSummaryCardsProps) {
  return (
    <section
      aria-label="Pallet inventory summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCard
        title="Total Pallets"
        value={summary.totalPallets}
        subtitle="Registered pallet records"
        icon={Boxes}
      />
      <KpiCard
        title="In Warehouse"
        value={summary.inWarehouseCount}
        subtitle="Currently assigned to bays"
        icon={PackageCheck}
      />
      <KpiCard
        title="Unloaded Pallets"
        value={summary.unloadedCount}
        subtitle="Dispatched back to A1"
        icon={ArrowUpFromLine}
      />
      <KpiCard
        title="Total Quantity"
        value={summary.totalQuantity}
        subtitle="Units across all pallets"
        icon={Layers3}
      />
    </section>
  )
}
