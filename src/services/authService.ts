import { apiRequest } from '@/services/apiClient'
import type {
  AuthUser,
  LoginCredentials,
  LoginResponse,
  RefreshTokenResponse,
} from '@/types/auth'

export const authService = {
  login(credentials: LoginCredentials): Promise<LoginResponse> {
    return apiRequest<LoginResponse>('/api/v1/auth/login/', {
      method: 'POST',
      body: credentials,
      skipAuth: true,
    })
  },

  refreshToken(refresh: string): Promise<RefreshTokenResponse> {
    return apiRequest<RefreshTokenResponse>('/api/v1/auth/refresh/', {
      method: 'POST',
      body: { refresh },
      skipAuth: true,
    })
  },

  getCurrentUser(): Promise<AuthUser> {
    return apiRequest<AuthUser>('/api/v1/auth/me/', {
      method: 'GET',
    })
  },
}
