import type { UserRole } from '@/types/auth'

export interface ManagedUser {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
  is_active: boolean
  date_joined: string
}

export interface CreateUserPayload {
  username: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
  password: string
  is_active: boolean
}

export interface UpdateUserPayload {
  username?: string
  email?: string
  first_name?: string
  last_name?: string
  role?: UserRole
  is_active?: boolean
  password?: string
}

export interface UserFleetSummary {
  total: number
  admins: number
  technicians: number
  auditors: number
  activeAdmins: number
}
