import { apiRequest } from '@/services/apiClient'
import type {
  LoadPalletPayload,
  PalletDetail,
  PalletOperationResponse,
  UnloadPalletPayload,
} from '@/types/warehouse'

export const palletService = {
  getPalletDetail(id: string, signal?: AbortSignal): Promise<PalletDetail> {
    return apiRequest<PalletDetail>(
      `/api/v1/pallets/${encodeURIComponent(id)}/`,
      {
        method: 'GET',
        signal,
      }
    )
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
