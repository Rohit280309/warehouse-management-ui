import { Eye } from 'lucide-react'

import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import type { NavItem } from '@/types/navigation'

export interface ModulePlaceholderPageProps {
  navItem: NavItem
  isReadOnly?: boolean
}

export function ModulePlaceholderPage({
  navItem,
  isReadOnly = false,
}: ModulePlaceholderPageProps) {
  const Icon = navItem.icon

  return (
    <div className="space-y-6">
      <PageHeader
        title={navItem.label}
        description={navItem.description}
        actions={
          isReadOnly ? (
            <Badge variant="secondary" className="gap-1">
              <Eye className="size-3" aria-hidden="true" />
              <span>Read-only access</span>
            </Badge>
          ) : undefined
        }
      />

      <Card className="border border-border shadow-none ring-0">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-primary">
              <Icon className="size-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-medium text-foreground">
                {navItem.label} module shell
              </h2>
              <p className="text-sm text-muted-foreground">
                {isReadOnly
                  ? 'Your role has read-only visibility for this module. Operational data views will be rendered here.'
                  : 'This route is connected to the application shell. Business screens and live operational data will be rendered here.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
