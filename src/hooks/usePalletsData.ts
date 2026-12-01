import { useCallback, useEffect, useMemo, useState } from 'react'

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
  page: number
  pageSize: number
  totalCount: number
  ordering: string
  lastUpdatedAt: Date | null
  setStatusFilter: (filter: PalletStatusFilter) => void
  setSearchQuery: (query: string) => void
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  setOrdering: (ordering: string) => void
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

export function usePalletsData(canOperate: boolean): PalletsDataState {
  const [pallets, setPallets] = useState<PalletRecord[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [serverSummary, setServerSummary] =
    useState<PalletInventorySummary | null>(null)
  const [availableLocations, setAvailableLocations] = useState<
    WarehouseLocation[]
  >([])
  const [shuttles, setShuttles] = useState<ShuttleSummary[]>([])
  const [statusFilter, setStatusFilterState] =
    useState<PalletStatusFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(10)
  const [ordering, setOrderingState] = useState('-created_at')
  const [selectedPalletId, setSelectedPalletId] = useState<string | null>(null)
  const [detailAttempt, setDetailAttempt] = useState(0)
  const [detailState, setDetailState] =
    useState<PalletDetailFetchState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextQuery = searchQuery.trim()
      setDebouncedQuery((prev) => {
        if (prev !== nextQuery) {
          setPage(1)
        }
        return nextQuery
      })
    }, 250)

    return () => window.clearTimeout(timer)
  }, [searchQuery])

  const setStatusFilter = useCallback((nextFilter: PalletStatusFilter) => {
    setStatusFilterState(nextFilter)
    setPage(1)
  }, [])

  const setPageSize = useCallback((nextPageSize: number) => {
    setPageSizeState(nextPageSize)
    setPage(1)
  }, [])

  const setOrdering = useCallback((nextOrdering: string) => {
    setOrderingState(nextOrdering)
    setPage(1)
  }, [])

  const palletCount = pallets?.length ?? 0

  const refresh = useCallback(() => {
    if (palletCount === 0 && totalCount === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [palletCount, totalCount])

  useEffect(() => {
    const controller = new AbortController()
    let isMounted = true

    const filters: PalletListFilters = {
      page,
      page_size: pageSize,
      ordering,
    }
    if (debouncedQuery) {
      filters.q = debouncedQuery
    }
    if (statusFilter === 'IN_WAREHOUSE') {
      filters.in_warehouse = true
    } else if (statusFilter === 'UNLOADED') {
      filters.in_warehouse = false
    }

    async function loadPallets() {
      try {
        const listPromise = palletService.getPallets(
          filters,
          controller.signal
        )
        const availablePromise = canOperate
          ? warehouseService.getAvailableLocations(controller.signal)
          : Promise.resolve<WarehouseLocation[]>([])
        const shuttlePromise = canOperate
          ? dashboardService.getShuttleSummary(controller.signal)
          : Promise.resolve(null)

        const [listResult, availableResult, shuttleResult] =
          await Promise.allSettled([
            listPromise,
            availablePromise,
            shuttlePromise,
          ])

        if (!isMounted || controller.signal.aborted) {
          return
        }

        if (listResult.status === 'rejected') {
          const reason = listResult.reason
          if (reason instanceof ApiError && reason.status === 404 && page > 1) {
            setPage(1)
            return
          }
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Unable to load pallet inventory. Please try again.'
          )
          return
        }

        const payload = listResult.value
        const safeResults = Array.isArray(payload?.results)
          ? payload.results
          : []
        setError(null)
        setPallets(safeResults)
        setTotalCount(
          typeof payload?.count === 'number'
            ? payload.count
            : safeResults.length
        )

        if (payload.summary) {
          setServerSummary({
            totalPallets: payload.summary.total_pallets,
            inWarehouseCount: payload.summary.in_warehouse_count,
            unloadedCount: payload.summary.unloaded_count,
            totalQuantity: payload.summary.total_quantity,
          })
        } else {
          setServerSummary(null)
        }

        if (availableResult.status === 'fulfilled') {
          setAvailableLocations(availableResult.value)
        }

        if (shuttleResult.status === 'fulfilled' && shuttleResult.value) {
          setShuttles(shuttleResult.value.shuttles)
        }

        setLastUpdatedAt(new Date())
      } finally {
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
  }, [canOperate, debouncedQuery, statusFilter, page, pageSize, ordering, reloadCounter])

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
    if (!selectedPalletId || !Array.isArray(pallets)) return null
    return pallets.find((item) => item.id === selectedPalletId) ?? null
  }, [selectedPalletId, pallets])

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
    () => serverSummary ?? computeSummary(Array.isArray(pallets) ? pallets : []),
    [serverSummary, pallets]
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
    page,
    pageSize,
    totalCount,
    ordering,
    lastUpdatedAt,
    setStatusFilter,
    setSearchQuery,
    setPage,
    setPageSize,
    setOrdering,
    selectPallet,
    retryDetail,
    refresh,
    loadPallet,
    unloadPallet,
  }
}
