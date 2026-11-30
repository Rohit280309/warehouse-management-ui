export type ShuttleStatus = 'IDLE' | 'BUSY' | 'OFFLINE'

export type MovementOperation = 'LOAD' | 'UNLOAD'

export interface ShuttleSummary {
  id: string
  identifier: string
  status: ShuttleStatus
  battery_percentage: number
  created_at: string
  updated_at: string
}

export interface PalletMovement {
  id: string
  pallet_id: string
  pallet_number: string
  barcode: string
  operation: MovementOperation
  source_location: string
  source_location_code: string
  destination_location: string
  destination_location_code: string
  shuttle: string
  shuttle_identifier: string
  performed_by: string
  performed_by_username: string
  created_at: string
}

export interface OccupancyMetrics {
  total_storage_locations: number
  occupied_locations: number
  available_locations: number
  occupancy_percentage: number
}

export interface DashboardOverview extends OccupancyMetrics {
  total_pallets: number
  shuttle_status: ShuttleStatus | null
  battery_percentage: number | null
  shuttle: ShuttleSummary | null
  recent_movements: PalletMovement[]
}

export interface DashboardShuttleResponse {
  shuttle_status: ShuttleStatus | null
  battery_percentage: number | null
  shuttle: ShuttleSummary | null
  shuttles: ShuttleSummary[]
}

export interface WarehouseHistorySnapshot {
  id: string
  snapshot_date: string
  occupied_count: number
  free_count: number
  occupancy_percentage: number
  created_at: string
}

export interface WarehouseHistoryComparison {
  days_recorded: number
  average_occupied: number
  average_free: number
  occupied_change_from_first: number
  occupied_change_from_latest: number
  latest_snapshot_date: string | null
}

export interface WarehouseHistorySummary {
  current: OccupancyMetrics
  history: WarehouseHistorySnapshot[]
  comparison: WarehouseHistoryComparison
}
