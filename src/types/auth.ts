export type UserRole = 'ADMIN' | 'TECHNICIAN' | 'AUDITOR'

export interface AuthUser {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  role: UserRole
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface LoginResponse {
  access: string
  refresh: string
  user: AuthUser
}

export interface RefreshTokenResponse {
  access: string
  refresh?: string
}
