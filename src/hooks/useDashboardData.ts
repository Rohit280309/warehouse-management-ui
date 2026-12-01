import { useCallback, useEffect, useRef, useState } from 'react'

import { useVisibilityPolling } from '@/hooks/useVisibilityPolling'

import { ApiError } from '@/services/apiClient'
import { dashboardService } from '@/services/dashboardService'
import type {
  DashboardOverview,
  ShuttleSummary,
  WarehouseHistorySummary,
} from '@/types/dashboard'

export interface DashboardDataState {
  overview: DashboardOverview | null
  shuttles: ShuttleSummary[]
  historySummary: WarehouseHistorySummary | null
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  lastUpdatedAt: Date | null
  refresh: () => void
}

const DASHBOARD_POLL_INTERVAL_MS = 5000

export function useDashboardData(recentMovementsLimit = 10): DashboardDataState {
  const [overview, setOverview] = useState<DashboardOverview | null>(null)
  const [shuttles, setShuttles] = useState<ShuttleSummary[]>([])
  const [historySummary, setHistorySummary] =
    useState<WarehouseHistorySummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)
  const activeRequestRef = useRef(0)
  const isFetchingRef = useRef(false)

  const refresh = useCallback(() => {
    if (overview === null) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [overview])

  const poll = useCallback(() => {
    setReloadCounter((count) => count + 1)
  }, [])

  useVisibilityPolling({
    intervalMs: DASHBOARD_POLL_INTERVAL_MS,
    isFetchingRef,
    onPoll: poll,
    resetKey: reloadCounter,
  })

  useEffect(() => {
    const controller = new AbortController()
    const requestId = activeRequestRef.current + 1
    activeRequestRef.current = requestId
    isFetchingRef.current = true
    let isMounted = true

    async function loadDashboard() {
      try {
        const [overviewResult, shuttleResult, historyResult] =
          await Promise.allSettled([
            dashboardService.getOverview(
              recentMovementsLimit,
              controller.signal
            ),
            dashboardService.getShuttleSummary(controller.signal),
            dashboardService.getWarehouseHistorySummary(controller.signal),
          ])

        if (!isMounted || controller.signal.aborted) {
          return
        }

        if (overviewResult.status === 'rejected') {
          const reason = overviewResult.reason
          const message =
            reason instanceof ApiError
              ? reason.message
              : 'Unable to load dashboard telemetry. Please try again.'
          setError(message)
          return
        }

        const nextOverview = overviewResult.value
        setError(null)
        setOverview(nextOverview)

        if (shuttleResult.status === 'fulfilled') {
          setShuttles(shuttleResult.value.shuttles)
        } else {
          setShuttles((prev) =>
            prev.length > 0
              ? prev
              : nextOverview.shuttle
                ? [nextOverview.shuttle]
                : []
          )
        }

        if (historyResult.status === 'fulfilled') {
          setHistorySummary(historyResult.value)
        } else {
          setHistorySummary((prev) => prev)
        }

        setLastUpdatedAt(new Date())
      } finally {
        if (activeRequestRef.current === requestId) {
          isFetchingRef.current = false
        }
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [recentMovementsLimit, reloadCounter])

  return {
    overview,
    shuttles,
    historySummary,
    isLoading,
    isRefreshing,
    error,
    lastUpdatedAt,
    refresh,
  }
}
