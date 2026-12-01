import { expect, test } from '@playwright/test'

import { signInViaUi, signOutViaUi } from './helpers/auth.ts'
import {
  getAdminCredentials,
  getAuditorCredentials,
  getTechnicianCredentials,
} from './helpers/env.ts'
import { openWarehouseViaSidebar } from './helpers/warehouse.ts'

test.describe('Authentication and Role-Based Access Control', () => {
  test('Admin login displays complete navigation including Users', async ({
    page,
  }) => {
    const admin = getAdminCredentials()
    await signInViaUi(page, admin)

    await expect(page.getByTestId('header-user-role')).toHaveText(
      'Administrator'
    )
    await expect(page.getByTestId('sidebar-nav-dashboard')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-warehouse')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-pallets')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-shuttle')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-movement-history')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-users')).toBeVisible()

    await signOutViaUi(page)
  })

  test('Technician login shows operational dashboard and hides Users module', async ({
    page,
  }) => {
    const technician = getTechnicianCredentials()
    await signInViaUi(page, technician)

    await expect(page.getByTestId('header-user-role')).toHaveText('Technician')
    await expect(page.getByTestId('sidebar-nav-dashboard')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-warehouse')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-pallets')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-shuttle')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-movement-history')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-users')).toHaveCount(0)

    await signOutViaUi(page)
  })

  test('Auditor login enforces read-only badges and hides Users module', async ({
    page,
  }) => {
    const auditor = getAuditorCredentials()
    await signInViaUi(page, auditor)

    await expect(page.getByTestId('header-user-role')).toHaveText('Auditor')
    await expect(page.getByText('Read-only access')).toBeVisible()
    await expect(page.getByTestId('sidebar-nav-users')).toHaveCount(0)

    await signOutViaUi(page)
  })

  test('Enforces role-based route restrictions and Auditor read-only protections', async ({
    page,
  }) => {
    // Unauthenticated users are redirected to /login from protected routes
    await page.goto('/warehouse')
    await page.waitForURL((url) => url.pathname === '/login')
    await page.goto('/users')
    await page.waitForURL((url) => url.pathname === '/login')

    // Invalid credentials remain on /login and display an error alert
    await page.getByLabel('Username').fill('invalid-e2e-user')
    await page
      .getByLabel('Password', { exact: true })
      .fill('wrong-password-123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)

    // Reset unauthenticated landing origin before signing in as Technician
    await page.goto('/')
    await page.waitForURL((url) => url.pathname === '/login')

    // Technician cannot access /users
    const technician = getTechnicianCredentials()
    await signInViaUi(page, technician)
    await page.goto('/users')
    const techDenied = page.getByTestId('access-denied-page')
    await expect(techDenied).toBeVisible()
    await expect(techDenied).toContainText('Restricted Module')
    await expect(techDenied).toContainText('TECHNICIAN')
    await techDenied.getByRole('button', { name: 'Return to Dashboard' }).click()
    await page.waitForURL((url) => url.pathname === '/')
    await signOutViaUi(page)

    // Auditor cannot access /users and has read-only UI on /warehouse and /pallets
    const auditor = getAuditorCredentials()
    await signInViaUi(page, auditor)
    await page.goto('/users')
    const auditorDenied = page.getByTestId('access-denied-page')
    await expect(auditorDenied).toBeVisible()
    await expect(auditorDenied).toContainText('Restricted Module')
    await expect(auditorDenied).toContainText('AUDITOR')

    await openWarehouseViaSidebar(page)
    await expect(
      page.getByText('Read-only access', { exact: true })
    ).toBeVisible()

    const emptyCell = page
      .locator(
        '[data-testid^="warehouse-cell-"][data-location-type="STORAGE"][data-occupied="false"]'
      )
      .first()
    if ((await emptyCell.count()) > 0) {
      await emptyCell.click()
      await expect(page.getByTestId('load-pallet-button')).toHaveCount(0)
      await expect(
        page.getByText('Read-only access: load actions are disabled.')
      ).toBeVisible()
    }

    const occupiedCell = page
      .locator(
        '[data-testid^="warehouse-cell-"][data-location-type="STORAGE"][data-occupied="true"]'
      )
      .first()
    if ((await occupiedCell.count()) > 0) {
      await occupiedCell.click()
      await expect(page.getByTestId('unload-pallet-button')).toHaveCount(0)
      await expect(
        page.getByText('Read-only access: unload actions are disabled.')
      ).toBeVisible()
    }

    await page.getByTestId('sidebar-nav-pallets').click()
    await page.waitForURL((url) => url.pathname === '/pallets')
    await expect(page.getByRole('button', { name: 'Load Pallet' })).toHaveCount(
      0
    )
  })
})
