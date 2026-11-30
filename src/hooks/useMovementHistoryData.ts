import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/services/apiClient'
import { palletService } from '@/services/palletService'
import type { MovementOperation, PalletMovement } from '@/types/dashboard'
import type { PalletDetail } from '@/types/warehouse'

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
  selectedMovement: PalletMovement | null
  selectedPalletDetail: PalletDetail | null
  isLoading: boolean
  isRefreshing: boolean
  isLoadingPalletDetail: boolean
  palletDetailError: string | null
  error: string | null
  lastUpdatedAt: Date | null
  setFilters: (updater: (prev: MovementHistoryFilters) => MovementHistoryFilters) => void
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
  const [filters, setFilters] =
    useState<MovementHistoryFilters>(INITIAL_FILTERS)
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

  const refresh = useCallback(() => {
    if (movements.length === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [movements.length])

  useEffect(() => {
    const controller = new AbortController()
    let isMounted = true

    async function loadMovements() {
      try {
        const list = await palletService.getMovements(
          undefined,
          controller.signal
        )
        if (!isMounted || controller.signal.aborted) {
          return
        }
        setError(null)
        setMovements(list)
        setLastUpdatedAt(new Date())
      } catch (err) {
        if (!isMounted || controller.signal.aborted) {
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
  }, [reloadCounter])

  const selectedMovement = useMemo(
    () =>
      selectedMovementId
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
    const targetAttempt = detailAttempt + reloadCounter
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
          setDetailState({
            palletId: targetPalletId,
            attempt: targetAttempt,
            detail: null,
            error:
              err instanceof ApiError
                ? err.message
                : 'Unable to load associated pallet details.',
          })
        }
      }
    }

    void loadPalletDetail()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [selectedPalletId, detailAttempt, reloadCounter])

  const currentAttempt = detailAttempt + reloadCounter
  const hasCurrentDetailState =
    Boolean(selectedPalletId) &&
    detailState?.palletId === selectedPalletId &&
    detailState?.attempt === currentAttempt

  const selectedPalletDetail = hasCurrentDetailState
    ? (detailState?.detail ?? null)
    : null
  const palletDetailError = hasCurrentDetailState
    ? (detailState?.error ?? null)
    : null
  const isLoadingPalletDetail =
    Boolean(selectedPalletId) && !hasCurrentDetailState

  const summary = useMemo(() => computeSummary(movements), [movements])

  const shuttleOptions = useMemo(
    () =>
      Array.from(new Set(movements.map((m) => m.shuttle_identifier))).sort(),
    [movements]
  )

  const operatorOptions = useMemo(
    () =>
      Array.from(new Set(movements.map((m) => m.performed_by_username))).sort(),
    [movements]
  )

  const filteredMovements = useMemo(
    () => filterMovements(movements, filters),
    [movements, filters]
  )

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS)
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
    selectedMovement,
    selectedPalletDetail,
    isLoading,
    isRefreshing,
    isLoadingPalletDetail,
    palletDetailError,
    error,
    lastUpdatedAt,
    setFilters,
    resetFilters,
    selectMovement,
    retryPalletDetail,
    refresh,
  }
}
