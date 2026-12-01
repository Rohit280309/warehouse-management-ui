import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/services/apiClient'
import { userService } from '@/services/userService'
import type { UserRole } from '@/types/auth'
import type {
  CreateUserPayload,
  ManagedUser,
  UpdateUserPayload,
  UserFleetSummary,
} from '@/types/users'

export function computeUserSummary(
  users: readonly ManagedUser[]
): UserFleetSummary {
  let admins = 0
  let technicians = 0
  let auditors = 0
  let activeAdmins = 0

  for (const user of users) {
    if (user.role === 'ADMIN') {
      admins += 1
      if (user.is_active) activeAdmins += 1
    } else if (user.role === 'TECHNICIAN') {
      technicians += 1
    } else if (user.role === 'AUDITOR') {
      auditors += 1
    }
  }

  return {
    total: users.length,
    admins,
    technicians,
    auditors,
    activeAdmins,
  }
}

export function getDeactivationBlockReason(
  targetUser: ManagedUser,
  currentUserId: string | undefined,
  activeAdmins: number
): string | null {
  if (!targetUser.is_active) {
    return null
  }
  if (currentUserId && targetUser.id === currentUserId) {
    return 'You cannot deactivate your own active account.'
  }
  if (targetUser.role === 'ADMIN' && activeAdmins <= 1) {
    return 'At least one active administrator account is required.'
  }
  return null
}

export function getRoleChangeBlockReason(
  targetUser: ManagedUser,
  nextRole: UserRole,
  currentUserId: string | undefined,
  activeAdmins: number
): string | null {
  if (targetUser.role === 'ADMIN' && nextRole !== 'ADMIN') {
    if (currentUserId && targetUser.id === currentUserId) {
      return 'You cannot remove your own administrator role.'
    }
    if (targetUser.is_active && activeAdmins <= 1) {
      return 'Cannot change the role of the last active administrator.'
    }
  }
  return null
}

export interface UsersDataState {
  users: ManagedUser[]
  summary: UserFleetSummary
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  lastUpdatedAt: Date | null
  refresh: () => void
  createUser: (payload: CreateUserPayload) => Promise<ManagedUser>
  updateUser: (
    targetUser: ManagedUser,
    payload: UpdateUserPayload
  ) => Promise<ManagedUser>
  resetPassword: (id: string, password: string) => Promise<ManagedUser>
  setUserActiveStatus: (
    targetUser: ManagedUser,
    isActive: boolean
  ) => Promise<ManagedUser>
}

export function useUsersData(currentUserId?: string): UsersDataState {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [reloadCounter, setReloadCounter] = useState(0)

  const refresh = useCallback(() => {
    if (users.length === 0) {
      setIsLoading(true)
    } else {
      setIsRefreshing(true)
    }
    setError(null)
    setReloadCounter((count) => count + 1)
  }, [users.length])

  useEffect(() => {
    const controller = new AbortController()
    let isMounted = true

    async function loadUsers() {
      try {
        const list = await userService.getUsers(controller.signal)
        if (!isMounted || controller.signal.aborted) {
          return
        }
        setError(null)
        setUsers(list)
        setLastUpdatedAt(new Date())
      } catch (err) {
        if (!isMounted || controller.signal.aborted) {
          return
        }
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load users. Please try again.'
        )
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void loadUsers()

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [reloadCounter])

  const summary = useMemo(() => computeUserSummary(users), [users])

  const createUser = useCallback(async (payload: CreateUserPayload) => {
    const created = await userService.createUser(payload)
    setUsers((prev) => [created, ...prev])
    setReloadCounter((count) => count + 1)
    return created
  }, [])

  const updateUser = useCallback(
    async (targetUser: ManagedUser, payload: UpdateUserPayload) => {
      if (payload.role) {
        const blockReason = getRoleChangeBlockReason(
          targetUser,
          payload.role,
          currentUserId,
          summary.activeAdmins
        )
        if (blockReason) {
          throw new ApiError(blockReason, 400)
        }
      }

      const updated = await userService.updateUser(targetUser.id, payload)
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setReloadCounter((count) => count + 1)
      return updated
    },
    [currentUserId, summary.activeAdmins]
  )

  const resetPassword = useCallback(async (id: string, password: string) => {
    const updated = await userService.updateUser(id, { password })
    setUsers((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    )
    return updated
  }, [])

  const setUserActiveStatus = useCallback(
    async (targetUser: ManagedUser, isActive: boolean) => {
      if (!isActive) {
        const blockReason = getDeactivationBlockReason(
          targetUser,
          currentUserId,
          summary.activeAdmins
        )
        if (blockReason) {
          throw new ApiError(blockReason, 400)
        }
      }

      const updated = await userService.updateUser(targetUser.id, {
        is_active: isActive,
      })
      setUsers((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setReloadCounter((count) => count + 1)
      return updated
    },
    [currentUserId, summary.activeAdmins]
  )

  return {
    users,
    summary,
    isLoading,
    isRefreshing,
    error,
    lastUpdatedAt,
    refresh,
    createUser,
    updateUser,
    resetPassword,
    setUserActiveStatus,
  }
}
