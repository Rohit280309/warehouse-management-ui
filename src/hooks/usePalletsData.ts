import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useVisibilityPolling } from '@/hooks/useVisibilityPolling'

import { ApiError } from '@/services/apiClient'
import { dashboardService } from '@/services/dashboardService'
import { palletService } from '@/services/palletService'
import { warehouseService } from '@/services/warehouseService'
import type { ShuttleSummary } from '@/types/dashboard'
import type {
  LoadPalletPayload,
  PalletDetail,
  PalletListFilters,
  PalletOperationResponse,
  PalletRecord,
  PalletStatusFilter,
  UnloadPalletPayload,
  WarehouseLocation,
} from '@/types/warehouse'

export interface PalletInventorySummary {
  totalPallets: number
  inWarehouseCount: number
  unloadedCount: number
  totalQuantity: number
}

export interface PalletsDataState {
  pallets: PalletRecord[]
  summary: PalletInventorySummary
  availableLocations: WarehouseLocation[]
  shuttles: ShuttleSummary[]
  selectedPallet: PalletRecord | null
  selectedPalletDetail: PalletDetail | null
  isLoading: boolean
  isRefreshing: boolean
  isLoadingDetail: boolean
  detailError: string | null
  error: string | null
  statusFilter: PalletStatusFilter
  searchQuery: string
  lastUpdatedAt: Date | null
  setStatusFilter: (filter: PalletStatusFilter) => void
  setSearchQuery: (query: string) => void
  selectPallet: (id: string | null) => void
  retryDetail: () => void
  refresh: () => void
  loadPallet: (payload: LoadPalletPayload) => Promise<PalletOperationResponse>
  unloadPallet: (
    payload: UnloadPalletPayload
  ) => Promise<PalletOperationResponse>
}

interface PalletDetailFetchState {
  palletId: string
  attempt: number
  detail: PalletDetail | null
  error: string | null
}

function computeSummary(records: readonly PalletRecord[]): PalletInventorySummary {
  let inWarehouseCount = 0
  let totalQuantity = 0

  for (const pallet of records) {
    if (pallet.is_in_warehouse) {
      inWarehouseCount += 1
    }
    totalQuantity += pallet.quantity
  }

  return {
    totalPallets: records.length,
    inWarehouseCount,
    unloadedCount: records.length - inWarehouseCount,
    totalQuantity,
  }
}

const PALLETS_POLL_INTERVAL_MS = 5000

export function usePalletsData(canOperate: boolean): PalletsDataState {
  const [pallets, setPallets] = useState<PalletRecord[]>([])
  const [allPalletsForSummary, setAllPalletsForSummary] = useState<
    PalletRecord[]
  >([])
  const [availableLocations, setAvailableLocations] = useState<
    WarehouseLocation[]
  >([])
  const [shuttles, setShuttles] = useState<ShuttleSummary[]>([])
  const [statusFilter, setStatusFilter] = useState<PalletStatusFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null)
  const [detailAttempt, setDetailAttempt] = useState(0)
  const [detailState, setDetailState] =
    useState<PalletDetailFetchState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)
  const activeRequestRef = useRef(0)
  const isFetchingRef = useRef(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 250)

    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const refresh = useCallback(() => {
    if (allPalletsForSummary.length === 0 && pallets.length === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [allPalletsForSummary.length, pallets.length])

  const poll = useCallback(() => {
    setReloadCounter((count) => count + 1)
  }, [])

  useVisibilityPolling({
    intervalMs: PALLETS_POLL_INTERVAL_MS,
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

    const filters: PalletListFilters = {}
    if (debouncedQuery) {
      filters.q = debouncedQuery
    }
    if (statusFilter === 'IN_WAREHOUSE') {
      filters.in_warehouse = true
    } else if (statusFilter === 'UNLOADED') {
      filters.in_warehouse = false
    }

    const isFiltered =
      Boolean(filters.q) || filters.in_warehouse !== undefined

    async function loadPallets() {
      try {
        const listPromise = palletService.getPallets(
          filters,
          controller.signal
        )
        const summaryPromise = isFiltered
          ? palletService.getPallets(undefined, controller.signal)
          : listPromise
        const availablePromise = canOperate
          ? warehouseService.getAvailableLocations(controller.signal)
          : Promise.resolve<WarehouseLocation[]>([])
        const shuttlePromise = canOperate
          ? dashboardService.getShuttleSummary(controller.signal)
          : Promise.resolve(null)

        const [listResult, summaryResult, availableResult, shuttleResult] =
          await Promise.allSettled([
            listPromise,
            summaryPromise,
            availablePromise,
            shuttlePromise,
          ])

        if (!isMounted || controller.signal.aborted) {
          return
        }

        if (listResult.status === 'rejected') {
          const reason = listResult.reason
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Unable to load pallet inventory. Please try again.'
          )
          return
        }

        setError(null)
        setPallets(listResult.value)

        if (summaryResult.status === 'fulfilled') {
          setAllPalletsForSummary(summaryResult.value)
        }

        if (availableResult.status === 'fulfilled') {
          setAvailableLocations(availableResult.value)
        }

        if (shuttleResult.status === 'fulfilled' && shuttleResult.value) {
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

    void loadPallets()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [canOperate, debouncedQuery, statusFilter, reloadCounter])

  useEffect(() => {
    if (!selectedPalletId) {
      return
    }

    const targetId = selectedPalletId
    const targetAttempt = detailAttempt
    const controller = new AbortController()
    let isMounted = true

    async function loadDetail() {
      try {
        const detail = await palletService.getPalletDetail(
          targetId,
          controller.signal
        )
        if (isMounted && !controller.signal.aborted) {
          setDetailState({
            palletId: targetId,
            attempt: targetAttempt,
            detail,
            error: null,
          })
        }
      } catch (err) {
        if (isMounted && !controller.signal.aborted) {
          setDetailState((prev) =>
            prev?.palletId === targetId && prev.detail
              ? { ...prev, attempt: targetAttempt }
              : {
                  palletId: targetId,
                  attempt: targetAttempt,
                  detail: null,
                  error:
                    err instanceof ApiError
                      ? err.message
                      : 'Unable to load pallet details.',
                }
          )
        }
      }
    }

    void loadDetail()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [selectedPalletId, detailAttempt, reloadCounter])

  const selectedPallet = useMemo(() => {
    if (!selectedPalletId) return null
    return (
      pallets.find((item) => item.id === selectedPalletId) ??
      allPalletsForSummary.find((item) => item.id === selectedPalletId) ??
      null
    )
  }, [selectedPalletId, pallets, allPalletsForSummary])

  const hasCurrentDetailState =
    Boolean(selectedPalletId) &&
    detailState?.palletId === selectedPalletId &&
    detailState?.attempt === detailAttempt

  const selectedPalletDetail = hasCurrentDetailState
    ? (detailState?.detail ?? null)
    : null
  const detailError = hasCurrentDetailState
    ? (detailState?.error ?? null)
    : null
  const isLoadingDetail = Boolean(selectedPalletId) && !hasCurrentDetailState

  const summary = useMemo(
    () => computeSummary(allPalletsForSummary),
    [allPalletsForSummary]
  )

  const selectPallet = useCallback((id: string | null) => {
    setSelectedPalletId(id)
  }, [])

  const retryDetail = useCallback(() => {
    setDetailAttempt((count) => count + 1)
  }, [])

  const loadPallet = useCallback(async (payload: LoadPalletPayload) => {
    const response = await palletService.loadPallet(payload)
    setIsRefreshing(true)
    setReloadCounter((count) => count + 1)
    return response
  }, [])

  const unloadPallet = useCallback(async (payload: UnloadPalletPayload) => {
    const response = await palletService.unloadPallet(payload)
    setIsRefreshing(true)
    setReloadCounter((count) => count + 1)
    return response
  }, [])

  return {
    pallets,
    summary,
    availableLocations,
    shuttles,
    selectedPallet,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingDetail,
    detailError,
    error,
    statusFilter,
    searchQuery,
    lastUpdatedAt,
    setStatusFilter,
    setSearchQuery,
    selectPallet,
    retryDetail,
    refresh,
    loadPallet,
    unloadPallet,
  }
}
