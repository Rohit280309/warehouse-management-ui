import { Eye, ShieldCheck, Users, Wrench } from 'lucide-react'

import { KpiCard } from '@/components/common/KpiCard'
import type { UserFleetSummary } from '@/types/users'

export interface UserSummaryCardsProps {
  summary: UserFleetSummary
}

export function UserSummaryCards({ summary }: UserSummaryCardsProps) {
  return (
    <section
      aria-label="User summary"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <KpiCard
        title="Total Users"
        value={summary.total}
        subtitle="Provisioned operator accounts"
        icon={Users}
      />
      <KpiCard
        title="Administrators"
        value={summary.admins}
        subtitle={`${summary.activeAdmins} active`}
        icon={ShieldCheck}
      />
      <KpiCard
        title="Technicians"
        value={summary.technicians}
        subtitle="Pallet floor operators"
        icon={Wrench}
      />
      <KpiCard
        title="Auditors"
        value={summary.auditors}
        subtitle="Read-only inspection accounts"
        icon={Eye}
      />
    </section>
  )
}
