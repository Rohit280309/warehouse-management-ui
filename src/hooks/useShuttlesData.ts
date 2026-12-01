import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/services/apiClient'
import { palletService } from '@/services/palletService'
import { shuttleService } from '@/services/shuttleService'
import type { PalletMovement, ShuttleSummary } from '@/types/dashboard'
import type {
  ShuttleFleetSummary,
  UpdateShuttleBatteryPayload,
  UpdateShuttleStatusPayload,
} from '@/types/shuttle'

export interface ShuttlesDataState {
  shuttles: ShuttleSummary[]
  summary: ShuttleFleetSummary
  selectedShuttle: ShuttleSummary | null
  selectedShuttleMovements: PalletMovement[]
  isLoading: boolean
  isRefreshing: boolean
  isLoadingDetail: boolean
  detailError: string | null
  error: string | null
  lastUpdatedAt: Date | null
  selectShuttle: (id: string | null) => void
  retryDetail: () => void
  refresh: () => void
  updateStatus: (
    id: string,
    payload: UpdateShuttleStatusPayload
  ) => Promise<ShuttleSummary>
  updateBattery: (
    id: string,
    payload: UpdateShuttleBatteryPayload
  ) => Promise<ShuttleSummary>
}

interface ShuttleDetailFetchState {
  shuttleId: string
  attempt: number
  shuttle: ShuttleSummary | null
  movements: PalletMovement[]
  error: string | null
}

function computeSummary(shuttles: readonly ShuttleSummary[]): ShuttleFleetSummary {
  let idle = 0
  let busy = 0
  let offline = 0

  for (const shuttle of shuttles) {
    if (shuttle.status === 'IDLE') idle += 1
    else if (shuttle.status === 'BUSY') busy += 1
    else if (shuttle.status === 'OFFLINE') offline += 1
  }

  return {
    total: shuttles.length,
    idle,
    busy,
    offline,
  }
}

export function useShuttlesData(): ShuttlesDataState {
  const [shuttles, setShuttles] = useState<ShuttleSummary[]>([])
  const [selectedShuttleId, setSelectedShuttleId] = useState<string | null>(
    null
  )
  const [detailAttempt, setDetailAttempt] = useState(0)
  const [detailState, setDetailState] =
    useState<ShuttleDetailFetchState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  const refresh = useCallback(() => {
    if (shuttles.length === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [shuttles.length])

  useEffect(() => {
    const controller = new AbortController()
    let isMounted = true

    async function loadShuttles() {
      try {
        const list = await shuttleService.getShuttles(controller.signal)
        if (!isMounted || controller.signal.aborted) {
          return
        }
        setError(null)
        setShuttles(list)
        setLastUpdatedAt(new Date())
      } catch (err) {
        if (!isMounted || controller.signal.aborted) {
          return
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load shuttle fleet. Please try again.'
        )
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void loadShuttles()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [reloadCounter])

  useEffect(() => {
    if (!selectedShuttleId) {
      return
    }

    const targetId = selectedShuttleId
    const targetAttempt = detailAttempt + reloadCounter
    const controller = new AbortController()
    let isMounted = true

    async function loadDetail() {
      const [detailResult, movementsResult] = await Promise.allSettled([
        shuttleService.getShuttleDetail(targetId, controller.signal),
        palletService.getMovements(
          { shuttle_id: targetId, page_size: 15 },
          controller.signal
        ),
      ])

      if (!isMounted || controller.signal.aborted) {
        return
      }

      if (detailResult.status === 'rejected') {
        const reason = detailResult.reason
        setDetailState({
          shuttleId: targetId,
          attempt: targetAttempt,
          shuttle: null,
          movements: [],
          error:
            reason instanceof ApiError
              ? reason.message
              : 'Unable to load shuttle details.',
        })
        return
      }

      const shuttleMovements =
        movementsResult.status === 'fulfilled'
          ? movementsResult.value.results
              .filter((movement) => movement.shuttle === targetId)
              .slice(0, 15)
          : []

      setDetailState({
        shuttleId: targetId,
        attempt: targetAttempt,
        shuttle: detailResult.value,
        movements: shuttleMovements,
        error: null,
      })
    }

    void loadDetail()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [selectedShuttleId, detailAttempt, reloadCounter])

  const currentAttempt = detailAttempt + reloadCounter
  const hasCurrentDetailState =
    Boolean(selectedShuttleId) &&
    detailState?.shuttleId === selectedShuttleId &&
    detailState?.attempt === currentAttempt

  const selectedShuttle = useMemo(() => {
    if (!selectedShuttleId) return null
    if (hasCurrentDetailState && detailState?.shuttle) {
      return detailState.shuttle
    }
    return shuttles.find((item) => item.id === selectedShuttleId) ?? null
  }, [selectedShuttleId, hasCurrentDetailState, detailState, shuttles])

  const selectedShuttleMovements = hasCurrentDetailState
    ? (detailState?.movements ?? [])
    : []
  const detailError = hasCurrentDetailState
    ? (detailState?.error ?? null)
    : null
  const isLoadingDetail = Boolean(selectedShuttleId) && !hasCurrentDetailState

  const summary = useMemo(() => computeSummary(shuttles), [shuttles])

  const selectShuttle = useCallback((id: string | null) => {
    setSelectedShuttleId(id)
  }, [])

  const retryDetail = useCallback(() => {
    setDetailAttempt((count) => count + 1)
  }, [])

  const updateStatus = useCallback(
    async (id: string, payload: UpdateShuttleStatusPayload) => {
      const updated = await shuttleService.updateShuttleStatus(id, payload)
      setShuttles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setReloadCounter((count) => count + 1)
      return updated
    },
    []
  )

  const updateBattery = useCallback(
    async (id: string, payload: UpdateShuttleBatteryPayload) => {
      const updated = await shuttleService.updateShuttleBattery(id, payload)
      setShuttles((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setReloadCounter((count) => count + 1)
      return updated
    },
    []
  )

  return {
    shuttles,
    summary,
    selectedShuttle,
    selectedShuttleMovements,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    detailError,
    error,
    lastUpdatedAt,
    selectShuttle,
    retryDetail,
    refresh,
    updateStatus,
    updateBattery,
  }
}
