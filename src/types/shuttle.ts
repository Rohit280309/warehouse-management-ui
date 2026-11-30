import type { ShuttleStatus } from '@/types/dashboard'

export interface UpdateShuttleStatusPayload {
  status: ShuttleStatus
}

export interface UpdateShuttleBatteryPayload {
  battery_percentage: number
}

export interface ShuttleFleetSummary {
  total: number
  idle: number
  busy: number
  offline: number
}
