import { apiRequest } from '@/services/apiClient'
import type { PalletMovement } from '@/types/dashboard'
import type {
  LoadPalletPayload,
  PalletDetail,
  PalletListFilters,
  PalletOperationResponse,
  PalletRecord,
  UnloadPalletPayload,
} from '@/types/warehouse'

export const palletService = {
  getPallets(
    filters?: PalletListFilters,
    signal?: AbortSignal
  ): Promise<PalletRecord[]> {
    const params = new URLSearchParams()
    if (filters?.q?.trim()) {
      params.set('q', filters.q.trim())
    }
    if (filters?.in_warehouse !== undefined) {
      params.set('in_warehouse', String(filters.in_warehouse))
    }
    const query = params.toString()
    const path = query ? `/api/v1/pallets/?${query}` : '/api/v1/pallets/'

    return apiRequest<PalletRecord[]>(path, {
      method: 'GET',
      signal,
    })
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

  getMovements(
    filters?: { pallet_id?: string; operation?: string },
    signal?: AbortSignal
  ): Promise<PalletMovement[]> {
    const params = new URLSearchParams()
    if (filters?.pallet_id) {
      params.set('pallet_id', filters.pallet_id)
    }
    if (filters?.operation) {
      params.set('operation', filters.operation)
    }
    const query = params.toString()
    const path = query
      ? `/api/v1/pallets/movements/?${query}`
      : '/api/v1/pallets/movements/'

    return apiRequest<PalletMovement[]>(path, {
      method: 'GET',
      signal,
    })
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
