import { ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/hooks/useAuth'

export function AccessDeniedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div data-testid="access-denied-page" className="space-y-6">
      <PageHeader
        title="Access Denied"
        description="You do not have permission to view this module."
      />

      <Card className="border border-border shadow-none ring-0">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 text-destructive">
              <ShieldAlert className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground">
                Restricted Module
              </h2>
              <p className="text-sm text-muted-foreground">
                Your current role ({user?.role ?? 'UNKNOWN'}) is not authorized
                to access this route. Contact an administrator if you require
                elevated permissions.
              </p>
            </div>
          </div>

          <Button type="button" onClick={() => navigate('/')}>
            Return to Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
