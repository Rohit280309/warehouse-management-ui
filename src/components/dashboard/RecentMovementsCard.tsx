import { ArrowRight, History } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'

import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDateTime } from '@/lib/formatters'
import type { PalletMovement } from '@/types/dashboard'

export interface RecentMovementsCardProps {
  movements: readonly PalletMovement[]
  className?: string
}

export function RecentMovementsCard({
  movements,
  className,
}: RecentMovementsCardProps) {
  return (
    <Card className={cn('border border-border shadow-none ring-0', className)}>
      <CardHeader className="border-b border-border">
        <CardTitle className="text-sm font-semibold">
          Recent Pallet Movements
        </CardTitle>
        <CardDescription>
          Latest pallet load and unload activity across the facility.
        </CardDescription>
        <CardAction>
          <Button asChild variant="outline" size="sm">
            <Link to="/movement-history">
              <span>Full history</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent>
        {movements.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/40 px-4 py-10 text-center">
            <History
              className="mb-2 size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              No pallet movements recorded
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Load and unload operations will appear here as pallets move
              between A1 and storage locations.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Pallet Number</TableHead>
                <TableHead>Operation</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Performed By</TableHead>
                <TableHead className="text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell className="font-medium text-foreground">
                    {movement.pallet_number}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={movement.operation} />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground">
                    {movement.source_location_code}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground">
                    {movement.destination_location_code}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {movement.performed_by_username}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">
                    {formatDateTime(movement.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
