import { apiRequest } from '@/services/apiClient'
import type {
  CreateUserPayload,
  ManagedUser,
  UpdateUserPayload,
} from '@/types/users'

export const userService = {
  getUsers(signal?: AbortSignal): Promise<ManagedUser[]> {
    return apiRequest<ManagedUser[]>('/api/v1/auth/users/', {
      method: 'GET',
      signal,
    })
  },

  createUser(payload: CreateUserPayload): Promise<ManagedUser> {
    return apiRequest<ManagedUser>('/api/v1/auth/users/', {
      method: 'POST',
      body: payload,
    })
  },

  updateUser(id: string, payload: UpdateUserPayload): Promise<ManagedUser> {
    return apiRequest<ManagedUser>(
      `/api/v1/auth/users/${encodeURIComponent(id)}/`,
      {
        method: 'PATCH',
        body: payload,
      }
    )
  },
}
