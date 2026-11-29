import type { LucideIcon } from 'lucide-react'

import type { UserRole } from '@/types/auth'

export type AppRoutePath =
  | '/'
  | '/warehouse'
  | '/pallets'
  | '/shuttle'
  | '/movement-history'
  | '/users'

export interface NavItem {
  id: string
  label: string
  path: AppRoutePath
  icon: LucideIcon
  description: string
  allowedRoles: readonly UserRole[]
  readOnlyRoles?: readonly UserRole[]
}

export interface BreadcrumbSegment {
  label: string
  path?: AppRoutePath
}

export interface ShellUser {
  name: string
  email: string
  role: string
  initials: string
}
