import { apiRequest } from '@/services/apiClient'
import type {
  DashboardOverview,
  DashboardShuttleResponse,
  OccupancyMetrics,
  PalletMovement,
  WarehouseHistorySummary,
} from '@/types/dashboard'

export const dashboardService = {
  getOverview(limit = 10, signal?: AbortSignal): Promise<DashboardOverview> {
    return apiRequest<DashboardOverview>(`/api/v1/dashboard/?limit=${limit}`, {
      method: 'GET',
      signal,
    })
  },

  getShuttleSummary(signal?: AbortSignal): Promise<DashboardShuttleResponse> {
    return apiRequest<DashboardShuttleResponse>('/api/v1/dashboard/shuttle/', {
      method: 'GET',
      signal,
    })
  },

  getRecentMovements(
    limit = 10,
    signal?: AbortSignal
  ): Promise<PalletMovement[]> {
    return apiRequest<PalletMovement[]>(
      `/api/v1/dashboard/recent-movements/?limit=${limit}`,
      {
        method: 'GET',
        signal,
      }
    )
  },

  getOccupancy(signal?: AbortSignal): Promise<OccupancyMetrics> {
    return apiRequest<OccupancyMetrics>('/api/v1/dashboard/occupancy/', {
      method: 'GET',
      signal,
    })
  },

  getWarehouseHistorySummary(
    signal?: AbortSignal
  ): Promise<WarehouseHistorySummary> {
    return apiRequest<WarehouseHistorySummary>(
      '/api/v1/warehouse/history/summary/',
      {
        method: 'GET',
        signal,
      }
    )
  },
}
