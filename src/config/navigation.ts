import {
  Cpu,
  History,
  LayoutDashboard,
  Package,
  Users,
  Warehouse,
} from 'lucide-react'

import type { AuthUser, UserRole } from '@/types/auth'
import type { NavItem, ShellUser } from '@/types/navigation'

export const APP_NAME = 'WMS Console'
export const APP_SUBTITLE = 'Operations Platform'

export const SIDEBAR_NAV_ITEMS: readonly NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    description: 'Operational overview and facility status.',
    allowedRoles: ['ADMIN', 'TECHNICIAN', 'AUDITOR'],
  },
  {
    id: 'warehouse',
    label: 'Warehouse',
    path: '/warehouse',
    icon: Warehouse,
    description: 'Zones, aisles, racks, and storage topology.',
    allowedRoles: ['ADMIN', 'TECHNICIAN', 'AUDITOR'],
  },
  {
    id: 'pallets',
    label: 'Pallets',
    path: '/pallets',
    icon: Package,
    description: 'Pallet inventory, load units, and slot assignments.',
    allowedRoles: ['ADMIN', 'TECHNICIAN', 'AUDITOR'],
    readOnlyRoles: ['AUDITOR'],
  },
  {
    id: 'shuttle',
    label: 'Shuttle',
    path: '/shuttle',
    icon: Cpu,
    description: 'Automated shuttle fleet status and dispatch.',
    allowedRoles: ['ADMIN', 'TECHNICIAN', 'AUDITOR'],
    readOnlyRoles: ['AUDITOR'],
  },
  {
    id: 'movement-history',
    label: 'Movement History',
    path: '/movement-history',
    icon: History,
    description: 'Audit log of pallet transfers and rack movements.',
    allowedRoles: ['ADMIN', 'TECHNICIAN', 'AUDITOR'],
    readOnlyRoles: ['AUDITOR'],
  },
  {
    id: 'users',
    label: 'Users',
    path: '/users',
    icon: Users,
    description: 'Operator accounts, roles, and access control.',
    allowedRoles: ['ADMIN'],
  },
] as const

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  TECHNICIAN: 'Technician',
  AUDITOR: 'Auditor',
}

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return SIDEBAR_NAV_ITEMS.filter((item) => item.allowedRoles.includes(role))
}

export function isNavItemReadOnlyForRole(
  item: NavItem,
  role: UserRole
): boolean {
  return Boolean(item.readOnlyRoles?.includes(role))
}

export function toShellUser(user: AuthUser): ShellUser {
  const fullName = `${user.first_name} ${user.last_name}`.trim()
  const displayName = fullName || user.username

  const initials = fullName
    ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase()
    : user.username.slice(0, 2).toUpperCase()

  return {
    name: displayName,
    email: user.email || user.username,
    role: ROLE_LABELS[user.role],
    initials: initials || 'WM',
  }
}
