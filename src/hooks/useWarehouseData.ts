import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useVisibilityPolling } from '@/hooks/useVisibilityPolling'

import { ApiError } from '@/services/apiClient'
import { dashboardService } from '@/services/dashboardService'
import { palletService } from '@/services/palletService'
import { warehouseService } from '@/services/warehouseService'
import type { OccupancyMetrics, ShuttleSummary } from '@/types/dashboard'
import type {
  LoadPalletPayload,
  PalletDetail,
  PalletOperationResponse,
  UnloadPalletPayload,
  WarehouseLocation,
} from '@/types/warehouse'

export interface WarehouseDataState {
  locations: WarehouseLocation[]
  occupancy: OccupancyMetrics | null
  shuttles: ShuttleSummary[]
  selectedLocation: WarehouseLocation | null
  selectedPalletDetail: PalletDetail | null
  isLoading: boolean
  isRefreshing: boolean
  isLoadingDetail: boolean
  error: string | null
  lastUpdatedAt: Date | null
  selectLocation: (code: string | null) => void
  refresh: () => void
  loadPallet: (payload: LoadPalletPayload) => Promise<PalletOperationResponse>
  unloadPallet: (
    payload: UnloadPalletPayload
  ) => Promise<PalletOperationResponse>
}

interface PalletDetailFetchState {
  palletId: string
  detail: PalletDetail | null
}

const WAREHOUSE_POLL_INTERVAL_MS = 3000

export function useWarehouseData(): WarehouseDataState {
  const [locations, setLocations] = useState<WarehouseLocation[]>([])
  const [occupancy, setOccupancy] = useState<OccupancyMetrics | null>(null)
  const [shuttles, setShuttles] = useState<ShuttleSummary[]>([])
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [detailState, setDetailState] = useState<PalletDetailFetchState | null>(
    null
  )
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)
  const activeRequestRef = useRef(0)
  const isFetchingRef = useRef(false)

  const refresh = useCallback(() => {
    if (locations.length === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [locations.length])

  const poll = useCallback(() => {
    setReloadCounter((count) => count + 1)
  }, [])

  useVisibilityPolling({
    intervalMs: WAREHOUSE_POLL_INTERVAL_MS,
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

    async function loadWarehouse() {
      try {
        const [locationsResult, occupancyResult, shuttleResult] =
          await Promise.allSettled([
            warehouseService.getLocations(controller.signal),
            dashboardService.getOccupancy(controller.signal),
            dashboardService.getShuttleSummary(controller.signal),
          ])

        if (!isMounted || controller.signal.aborted) {
          return
        }

        if (locationsResult.status === 'rejected') {
          const reason = locationsResult.reason
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Unable to load warehouse locations. Please try again.'
          )
          return
        }

        const nextLocations = locationsResult.value
        setError(null)
        setLocations(nextLocations)

        if (occupancyResult.status === 'fulfilled') {
          setOccupancy(occupancyResult.value)
        } else {
          const storage = nextLocations.filter(
            (loc) => loc.location_type === 'STORAGE'
          )
          const occupied = storage.filter((loc) => loc.is_occupied).length
          const total = storage.length
          setOccupancy({
            total_storage_locations: total,
            occupied_locations: occupied,
            available_locations: total - occupied,
            occupancy_percentage:
              total > 0 ? Number(((occupied / total) * 100).toFixed(2)) : 0,
          })
        }

        if (shuttleResult.status === 'fulfilled') {
          setShuttles(shuttleResult.value.shuttles)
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

    void loadWarehouse()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [reloadCounter])

  const selectedLocation = useMemo(
    () =>
      selectedCode
        ? (locations.find((loc) => loc.code === selectedCode) ?? null)
        : null,
    [locations, selectedCode]
  )

  const selectedPalletId = selectedLocation?.pallet?.id ?? null

  useEffect(() => {
    if (!selectedPalletId) {
      return
    }

    const targetPalletId = selectedPalletId
    const controller = new AbortController()
    let isMounted = true

    async function loadPalletDetail() {
      try {
        const detail = await palletService.getPalletDetail(
          targetPalletId,
          controller.signal
        )
        if (isMounted && !controller.signal.aborted) {
          setDetailState({ palletId: targetPalletId, detail })
        }
      } catch {
        if (isMounted && !controller.signal.aborted) {
          setDetailState((prev) =>
            prev?.palletId === targetPalletId
              ? prev
              : { palletId: targetPalletId, detail: null }
          )
        }
      }
    }

    void loadPalletDetail()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [selectedPalletId, reloadCounter])

  const selectedPalletDetail =
    selectedPalletId && detailState?.palletId === selectedPalletId
      ? detailState.detail
      : null

  const isLoadingDetail =
    Boolean(selectedPalletId) && detailState?.palletId !== selectedPalletId

  const selectLocation = useCallback((code: string | null) => {
    setSelectedCode(code)
  }, [])

  const loadPallet = useCallback(async (payload: LoadPalletPayload) => {
    const response = await palletService.loadPallet(payload)
    setReloadCounter((count) => count + 1)
    return response
  }, [])

  const unloadPallet = useCallback(async (payload: UnloadPalletPayload) => {
    const response = await palletService.unloadPallet(payload)
    setReloadCounter((count) => count + 1)
    return response
  }, [])

  return {
    locations,
    occupancy,
    shuttles,
    selectedLocation,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    error,
    lastUpdatedAt,
    selectLocation,
    refresh,
    loadPallet,
    unloadPallet,
  }
}
