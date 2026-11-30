import { apiRequest } from '@/services/apiClient'
import type { WarehouseLocation } from '@/types/warehouse'

export const warehouseService = {
  getLocations(signal?: AbortSignal): Promise<WarehouseLocation[]> {
    return apiRequest<WarehouseLocation[]>('/api/v1/warehouse/locations/', {
      method: 'GET',
      signal,
    })
  },

  getAvailableLocations(signal?: AbortSignal): Promise<WarehouseLocation[]> {
    return apiRequest<WarehouseLocation[]>(
      '/api/v1/warehouse/locations/available/',
      {
        method: 'GET',
        signal,
      }
    )
  },

  getLocationDetail(
    code: string,
    signal?: AbortSignal
  ): Promise<WarehouseLocation> {
    return apiRequest<WarehouseLocation>(
      `/api/v1/warehouse/locations/${encodeURIComponent(code)}/`,
      {
        method: 'GET',
        signal,
      }
    )
  },
}
