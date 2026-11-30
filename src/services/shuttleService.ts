import { apiRequest } from '@/services/apiClient'
import type { ShuttleSummary } from '@/types/dashboard'
import type {
  UpdateShuttleBatteryPayload,
  UpdateShuttleStatusPayload,
} from '@/types/shuttle'

export const shuttleService = {
  getShuttles(signal?: AbortSignal): Promise<ShuttleSummary[]> {
    return apiRequest<ShuttleSummary[]>('/api/v1/shuttle/', {
      method: 'GET',
      signal,
    })
  },

  getShuttleDetail(
    id: string,
    signal?: AbortSignal
  ): Promise<ShuttleSummary> {
    return apiRequest<ShuttleSummary>(
      `/api/v1/shuttle/${encodeURIComponent(id)}/`,
      {
        method: 'GET',
        signal,
      }
    )
  },

  updateShuttleStatus(
    id: string,
    payload: UpdateShuttleStatusPayload
  ): Promise<ShuttleSummary> {
    return apiRequest<ShuttleSummary>(
      `/api/v1/shuttle/${encodeURIComponent(id)}/status/`,
      {
        method: 'PATCH',
        body: payload,
      }
    )
  },

  updateShuttleBattery(
    id: string,
    payload: UpdateShuttleBatteryPayload
  ): Promise<ShuttleSummary> {
    return apiRequest<ShuttleSummary>(
      `/api/v1/shuttle/${encodeURIComponent(id)}/battery/`,
      {
        method: 'PATCH',
        body: payload,
      }
    )
  },
}
