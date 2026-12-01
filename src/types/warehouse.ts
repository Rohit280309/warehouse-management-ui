import type { PalletMovement } from '@/types/dashboard'

export type WarehouseLocationType = 'TRANSFER' | 'STORAGE'

export type LocationFilterMode = 'ALL' | 'OCCUPIED' | 'AVAILABLE' | 'TRANSFER'

export type PalletStatusFilter = 'ALL' | 'IN_WAREHOUSE' | 'UNLOADED'

export interface PalletListFilters {
  q?: string
  in_warehouse?: boolean
  page?: number
  page_size?: number
  ordering?: string
}

export interface PalletSummaryMetrics {
  total_pallets: number
  in_warehouse_count: number
  unloaded_count: number
  total_quantity: number
}

export interface PaginatedPalletsResponse {
  count: number
  next: string | null
  previous: string | null
  summary?: PalletSummaryMetrics
  results: PalletRecord[]
}

export interface PalletMovementListFilters {
  pallet_id?: string
  operation?: string
  pallet_number?: string
  shuttle_id?: string
  shuttle_identifier?: string
  operator?: string
  date_from?: string
  date_to?: string
  page?: number
  page_size?: number
  ordering?: string
}

export interface MovementSummaryMetrics {
  total: number
  load_count: number
  unload_count: number
  today_count: number
  shuttle_options?: string[]
  operator_options?: string[]
}

export interface PaginatedMovementsResponse {
  count: number
  next: string | null
  previous: string | null
  summary?: MovementSummaryMetrics
  results: PalletMovement[]
}

export interface WarehousePalletSummary {
  id: string
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
}

export interface WarehouseLocation {
  id: string
  code: string
  location_type: WarehouseLocationType
  is_occupied: boolean
  pallet: WarehousePalletSummary | null
}

export interface PalletRecord {
  id: string
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string | null
  location_code: string | null
  is_in_warehouse: boolean
  created_at: string
  updated_at: string
}

export interface PalletDetail extends PalletRecord {
  movements: PalletMovement[]
}

export interface LoadPalletPayload {
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location_code: string
  shuttle_identifier?: string | null
}

export interface UnloadPalletPayload {
  location_code?: string | null
  pallet_id?: string | null
  shuttle_identifier?: string | null
}

export interface PalletOperationResponse {
  message: string
  pallet: PalletRecord
  movement: PalletMovement
}
