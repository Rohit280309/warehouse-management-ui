import { apiRequest } from '@/services/apiClient'
import type { PalletMovement } from '@/types/dashboard'
import type {
  LoadPalletPayload,
  PaginatedMovementsResponse,
  PaginatedPalletsResponse,
  PalletDetail,
  PalletListFilters,
  PalletMovementListFilters,
  PalletOperationResponse,
  PalletRecord,
  UnloadPalletPayload,
} from '@/types/warehouse'

export const palletService = {
  async getPallets(
    filters?: PalletListFilters,
    signal?: AbortSignal
  ): Promise<PaginatedPalletsResponse> {
    const params = new URLSearchParams()
    if (filters?.q?.trim()) {
      params.set('q', filters.q.trim())
    }
    if (filters?.in_warehouse !== undefined) {
      params.set('in_warehouse', String(filters.in_warehouse))
    }
    if (filters?.page !== undefined) {
      params.set('page', String(filters.page))
    }
    if (filters?.page_size !== undefined) {
      params.set('page_size', String(filters.page_size))
    }
    if (filters?.ordering) {
      params.set('ordering', filters.ordering)
    }
    const query = params.toString()
    const path = query ? `/api/v1/pallets/?${query}` : '/api/v1/pallets/'

    const response = await apiRequest<PaginatedPalletsResponse | PalletRecord[]>(
      path,
      {
        method: 'GET',
        signal,
      }
    )

    if (Array.isArray(response)) {
      return {
        count: response.length,
        next: null,
        previous: null,
        results: response,
      }
    }

    const results = Array.isArray(response?.results) ? response.results : []
    return {
      count: typeof response?.count === 'number' ? response.count : results.length,
      next: response?.next ?? null,
      previous: response?.previous ?? null,
      summary: response?.summary,
      results,
    }
  },

  getPalletDetail(id: string, signal?: AbortSignal): Promise<PalletDetail> {
    return apiRequest<PalletDetail>(
      `/api/v1/pallets/${encodeURIComponent(id)}/`,
      {
        method: 'GET',
        signal,
      }
    )
  },

  async getMovements(
    filters?: PalletMovementListFilters,
    signal?: AbortSignal
  ): Promise<PaginatedMovementsResponse> {
    const params = new URLSearchParams()
    if (filters?.pallet_id) {
      params.set('pallet_id', filters.pallet_id)
    }
    if (filters?.operation) {
      params.set('operation', filters.operation)
    }
    if (filters?.pallet_number?.trim()) {
      params.set('pallet_number', filters.pallet_number.trim())
    }
    if (filters?.shuttle_id) {
      params.set('shuttle_id', filters.shuttle_id)
    }
    if (filters?.shuttle_identifier) {
      params.set('shuttle_identifier', filters.shuttle_identifier)
    }
    if (filters?.operator) {
      params.set('operator', filters.operator)
    }
    if (filters?.date_from) {
      params.set('date_from', filters.date_from)
    }
    if (filters?.date_to) {
      params.set('date_to', filters.date_to)
    }
    if (filters?.page !== undefined) {
      params.set('page', String(filters.page))
    }
    if (filters?.page_size !== undefined) {
      params.set('page_size', String(filters.page_size))
    }
    if (filters?.ordering) {
      params.set('ordering', filters.ordering)
    }
    const query = params.toString()
    const path = query
      ? `/api/v1/pallets/movements/?${query}`
      : '/api/v1/pallets/movements/'

    const response = await apiRequest<
      PaginatedMovementsResponse | PalletMovement[]
    >(path, {
      method: 'GET',
      signal,
    })

    if (Array.isArray(response)) {
      return {
        count: response.length,
        next: null,
        previous: null,
        results: response,
      }
    }

    const results = Array.isArray(response?.results) ? response.results : []
    return {
      count:
        typeof response?.count === 'number' ? response.count : results.length,
      next: response?.next ?? null,
      previous: response?.previous ?? null,
      summary: response?.summary,
      results,
    }
  },

  loadPallet(payload: LoadPalletPayload): Promise<PalletOperationResponse> {
    return apiRequest<PalletOperationResponse>('/api/v1/pallets/load/', {
      method: 'POST',
      body: payload,
    })
  },

  unloadPallet(
    payload: UnloadPalletPayload
  ): Promise<PalletOperationResponse> {
    return apiRequest<PalletOperationResponse>('/api/v1/pallets/unload/', {
      method: 'POST',
      body: payload,
    })
  },
}
