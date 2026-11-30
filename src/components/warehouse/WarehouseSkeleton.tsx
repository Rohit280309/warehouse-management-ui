import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function WarehouseSkeleton() {
  return (
    <div
      className="space-y-6"
      aria-busy="true"
      aria-label="Loading warehouse floor map"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="border border-border shadow-none ring-0">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-7 w-14" />
                </div>
                <Skeleton className="size-9 rounded-md" />
              </div>
              <Skeleton className="h-3.5 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Skeleton className="h-12 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="border border-border shadow-none ring-0 lg:col-span-8">
          <CardHeader className="border-b border-border">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3.5 w-72" />
          </CardHeader>
          <CardContent className="grid grid-cols-5 gap-2">
            {Array.from({ length: 25 }).map((_, index) => (
              <Skeleton key={index} className="h-20 w-full rounded-lg" />
            ))}
          </CardContent>
        </Card>

        <Card className="border border-border shadow-none ring-0 lg:col-span-4">
          <CardHeader className="border-b border-border">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3.5 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-24 w-full rounded-md" />
            <Skeleton className="h-9 w-full rounded-md" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
