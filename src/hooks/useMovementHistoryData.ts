import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/services/apiClient'
import { palletService } from '@/services/palletService'
import type { MovementOperation, PalletMovement } from '@/types/dashboard'
import type { PalletDetail, PalletMovementListFilters } from '@/types/warehouse'

export type OperationFilter = 'ALL' | MovementOperation

export interface MovementHistorySummary {
  total: number
  loadCount: number
  unloadCount: number
  todayCount: number
}

export interface MovementHistoryFilters {
  operation: OperationFilter
  palletNumber: string
  shuttleIdentifier: string
  operator: string
  dateFrom: string
  dateTo: string
}

export interface MovementHistoryDataState {
  movements: PalletMovement[]
  filteredMovements: PalletMovement[]
  summary: MovementHistorySummary
  shuttleOptions: string[]
  operatorOptions: string[]
  filters: MovementHistoryFilters
  page: number
  pageSize: number
  totalCount: number
  ordering: string
  selectedMovement: PalletMovement | null
  selectedPalletDetail: PalletDetail | null
  isLoading: boolean
  isRefreshing: boolean
  isLoadingPalletDetail: boolean
  palletDetailError: string | null
  error: string | null
  lastUpdatedAt: Date | null
  setFilters: (updater: (prev: MovementHistoryFilters) => MovementHistoryFilters) => void
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  setOrdering: (ordering: string) => void
  resetFilters: () => void
  selectMovement: (id: string | null) => void
  retryPalletDetail: () => void
  refresh: () => void
}

interface PalletDetailFetchState {
  palletId: string
  attempt: number
  detail: PalletDetail | null
  error: string | null
}

const INITIAL_FILTERS: MovementHistoryFilters = {
  operation: 'ALL',
  palletNumber: '',
  shuttleIdentifier: 'ALL',
  operator: 'ALL',
  dateFrom: '',
  dateTo: '',
}

function getLocalDateKey(value: Date): string {
  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function computeSummary(movements: readonly PalletMovement[]): MovementHistorySummary {
  const todayKey = getLocalDateKey(new Date())
  let loadCount = 0
  let unloadCount = 0
  let todayCount = 0

  for (const movement of movements) {
    if (movement.operation === 'LOAD') loadCount += 1
    else if (movement.operation === 'UNLOAD') unloadCount += 1

    const createdDate = new Date(movement.created_at)
    if (!Number.isNaN(createdDate.getTime()) && getLocalDateKey(createdDate) === todayKey) {
      todayCount += 1
    }
  }

  return {
    total: movements.length,
    loadCount,
    unloadCount,
    todayCount,
  }
}

export function filterMovements(
  movements: readonly PalletMovement[],
  filters: MovementHistoryFilters
): PalletMovement[] {
  const normalizedPallet = filters.palletNumber.trim().toLowerCase()

  return movements.filter((movement) => {
    if (filters.operation !== 'ALL' && movement.operation !== filters.operation) {
      return false
    }

    if (
      normalizedPallet &&
      !movement.pallet_number.toLowerCase().includes(normalizedPallet)
    ) {
      return false
    }

    if (
      filters.shuttleIdentifier !== 'ALL' &&
      movement.shuttle_identifier !== filters.shuttleIdentifier
    ) {
      return false
    }

    if (
      filters.operator !== 'ALL' &&
      movement.performed_by_username !== filters.operator
    ) {
      return false
    }

    if (filters.dateFrom || filters.dateTo) {
      const createdDate = new Date(movement.created_at)
      if (Number.isNaN(createdDate.getTime())) {
        return false
      }
      const dateKey = getLocalDateKey(createdDate)
      if (filters.dateFrom && dateKey < filters.dateFrom) {
        return false
      }
      if (filters.dateTo && dateKey > filters.dateTo) {
        return false
      }
    }

    return true
  })
}

export function useMovementHistoryData(): MovementHistoryDataState {
  const [movements, setMovements] = useState<PalletMovement[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [serverSummary, setServerSummary] = useState<{
    summary: MovementHistorySummary
    shuttleOptions: string[]
    operatorOptions: string[]
  } | null>(null)
  const [filters, setFiltersState] =
    useState<MovementHistoryFilters>(INITIAL_FILTERS)
  const [debouncedPalletNumber, setDebouncedPalletNumber] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(10)
  const [ordering, setOrderingState] = useState('-created_at')
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(
    null
  )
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
      const next = filters.palletNumber.trim()
      setDebouncedPalletNumber((prev) => {
        if (prev !== next) {
          setPage(1)
        }
        return next
      })
    }, 250)

    return () => window.clearTimeout(timer)
  }, [filters.palletNumber])

  const setFilters = useCallback(
    (updater: (prev: MovementHistoryFilters) => MovementHistoryFilters) => {
      setFiltersState((prev) => {
        const next = updater(prev)
        if (
          next.operation !== prev.operation ||
          next.shuttleIdentifier !== prev.shuttleIdentifier ||
          next.operator !== prev.operator ||
          next.dateFrom !== prev.dateFrom ||
          next.dateTo !== prev.dateTo
        ) {
          setPage(1)
        }
        return next
      })
    },
    []
  )

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize)
    setPage(1)
  }, [])

  const setOrdering = useCallback((nextOrdering: string) => {
    setOrderingState(nextOrdering)
    setPage(1)
  }, [])

  const movementCount = movements?.length ?? 0

  const refresh = useCallback(() => {
    if (movementCount === 0 && totalCount === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [movementCount, totalCount])

  useEffect(() => {
    const controller = new AbortController()
    let isMounted = true

    const queryFilters: PalletMovementListFilters = {
      page,
      page_size: pageSize,
      ordering,
    }
    if (filters.operation !== 'ALL') {
      queryFilters.operation = filters.operation
    }
    if (debouncedPalletNumber) {
      queryFilters.pallet_number = debouncedPalletNumber
    }
    if (filters.shuttleIdentifier !== 'ALL') {
      queryFilters.shuttle_identifier = filters.shuttleIdentifier
    }
    if (filters.operator !== 'ALL') {
      queryFilters.operator = filters.operator
    }
    if (filters.dateFrom) {
      queryFilters.date_from = filters.dateFrom
    }
    if (filters.dateTo) {
      queryFilters.date_to = filters.dateTo
    }

    async function loadMovements() {
      try {
        const payload = await palletService.getMovements(
          queryFilters,
          controller.signal
        )
        if (!isMounted || controller.signal.aborted) {
          return
        }
        const safeResults = Array.isArray(payload?.results)
          ? payload.results
          : []
        setError(null)
        setMovements(safeResults)
        setTotalCount(
          typeof payload?.count === 'number'
            ? payload.count
            : safeResults.length
        )
        if (payload?.summary) {
          setServerSummary({
            summary: {
              total: payload.summary.total,
              loadCount: payload.summary.load_count,
              unloadCount: payload.summary.unload_count,
              todayCount: payload.summary.today_count,
            },
            shuttleOptions: payload.summary.shuttle_options ?? [],
            operatorOptions: payload.summary.operator_options ?? [],
          })
        } else {
          setServerSummary(null)
        }
        setLastUpdatedAt(new Date())
      } catch (err) {
        if (!isMounted || controller.signal.aborted) {
          return
        }
        if (err instanceof ApiError && err.status === 404 && page > 1) {
          setPage(1)
          return
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load movement history. Please try again.'
        )
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void loadMovements()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [
    debouncedPalletNumber,
    filters.operation,
    filters.shuttleIdentifier,
    filters.operator,
    filters.dateFrom,
    filters.dateTo,
    page,
    pageSize,
    ordering,
    reloadCounter,
  ])

  const selectedMovement = useMemo(
    () =>
      selectedMovementId && Array.isArray(movements)
        ? (movements.find((item) => item.id === selectedMovementId) ?? null)
        : null,
    [movements, selectedMovementId]
  )

  const selectedPalletId = selectedMovement?.pallet_id ?? null

  useEffect(() => {
    if (!selectedPalletId) {
      return
    }

    const targetPalletId = selectedPalletId
    const targetAttempt = detailAttempt
    const controller = new AbortController()
    let isMounted = true

    async function loadPalletDetail() {
      try {
        const detail = await palletService.getPalletDetail(
          targetPalletId,
          controller.signal
        )
        if (isMounted && !controller.signal.aborted) {
          setDetailState({
            palletId: targetPalletId,
            attempt: targetAttempt,
            detail,
            error: null,
          })
        }
      } catch (err) {
        if (isMounted && !controller.signal.aborted) {
          setDetailState((prev) =>
            prev?.palletId === targetPalletId && prev.detail
              ? { ...prev, attempt: targetAttempt }
              : {
                  palletId: targetPalletId,
                  attempt: targetAttempt,
                  detail: null,
                  error:
                    err instanceof ApiError
                      ? err.message
                      : 'Unable to load associated pallet details.',
                }
          )
        }
      }
    }

    void loadPalletDetail()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [selectedPalletId, detailAttempt, reloadCounter])

  const hasCurrentDetailState =
    Boolean(selectedPalletId) &&
    detailState?.palletId === selectedPalletId &&
    detailState?.attempt === detailAttempt

  const selectedPalletDetail = hasCurrentDetailState
    ? (detailState?.detail ?? null)
    : null
  const palletDetailError = hasCurrentDetailState
    ? (detailState?.error ?? null)
    : null
  const isLoadingPalletDetail =
    Boolean(selectedPalletId) && !hasCurrentDetailState

  const summary = useMemo(
    () =>
      serverSummary?.summary ??
      computeSummary(Array.isArray(movements) ? movements : []),
    [serverSummary, movements]
  )

  const shuttleOptions = useMemo(
    () =>
      serverSummary?.shuttleOptions ??
      Array.from(
        new Set(
          (Array.isArray(movements) ? movements : []).map(
            (m) => m.shuttle_identifier
          )
        )
      ).sort(),
    [serverSummary, movements]
  )

  const operatorOptions = useMemo(
    () =>
      serverSummary?.operatorOptions ??
      Array.from(
        new Set(
          (Array.isArray(movements) ? movements : []).map(
            (m) => m.performed_by_username
          )
        )
      ).sort(),
    [serverSummary, movements]
  )

  const filteredMovements = useMemo(
    () => (Array.isArray(movements) ? movements : []),
    [movements]
  )

  const resetFilters = useCallback(() => {
    setFiltersState(INITIAL_FILTERS)
    setDebouncedPalletNumber('')
    setPage(1)
  }, [])

  const selectMovement = useCallback((id: string | null) => {
    setSelectedMovementId(id)
  }, [])

  const retryPalletDetail = useCallback(() => {
    setDetailAttempt((count) => count + 1)
  }, [])

  return {
    movements,
    filteredMovements,
    summary,
    shuttleOptions,
    operatorOptions,
    filters,
    page,
    pageSize,
    totalCount,
    ordering,
    selectedMovement,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingPalletDetail,
    palletDetailError,
    error,
    lastUpdatedAt,
    setFilters,
    setPage,
    setPageSize,
    setOrdering,
    resetFilters,
    selectMovement,
    retryPalletDetail,
    refresh,
  }
}
