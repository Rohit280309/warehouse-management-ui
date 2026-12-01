import { expect, test } from '@playwright/test'

import { signInViaUi } from './helpers/auth.ts'
import { getAdminCredentials } from './helpers/env.ts'

test.describe('Admin-only User Management', () => {
  test('Admin can create, edit, reset password, and deactivate a managed user while self-deactivation is blocked', async ({
    page,
  }) => {
    const admin = getAdminCredentials()
    const uniqueId = Date.now().toString(36)
    const testUsername = `e2e_op_${uniqueId}`
    const initialPassword = `InitPass!${uniqueId}9`
    const updatedPassword = `ResetPass!${uniqueId}8`

    await signInViaUi(page, admin)

    await page.getByTestId('sidebar-nav-users').click()
    await page.waitForURL((url) => url.pathname === '/users')
    await expect(
      page.getByRole('heading', { name: 'Users', exact: true })
    ).toBeVisible()

    // Summary cards should be visible
    await expect(page.getByText('Total Users')).toBeVisible()
    await expect(page.getByText('Administrators')).toBeVisible()

    // Admin self-protection: admin cannot deactivate their own account
    await page.getByLabel('Search users').fill(admin.username)
    const adminRow = page.getByTestId(`user-row-${admin.username}`)
    await expect(adminRow).toBeVisible()
    await expect(adminRow).toContainText('You')
    await expect(
      page.getByTestId(`user-status-button-${admin.username}`)
    ).toBeDisabled()
    await page.getByLabel('Search users').fill('')

    let userCreated = false
    let userDeactivated = false

    try {
      // Create new Technician user
      await page.getByRole('button', { name: 'Create User' }).click()
      const createDialog = page.getByRole('dialog')
      await expect(
        createDialog.getByRole('heading', { name: 'Create User Account' })
      ).toBeVisible()

      await createDialog.getByLabel('Username').fill(testUsername)
      await createDialog.getByLabel('Role').selectOption('TECHNICIAN')
      await createDialog
        .getByLabel('Email')
        .fill(`${testUsername}@warehouse.local`)
      await createDialog.getByLabel('First Name').fill('E2E')
      await createDialog.getByLabel('Last Name').fill('Operator')
      await createDialog
        .getByLabel('Password', { exact: true })
        .fill(initialPassword)
      await createDialog
        .getByLabel('Confirm Password', { exact: true })
        .fill(initialPassword)
      await createDialog.getByRole('button', { name: 'Create User' }).click()
      await expect(createDialog).not.toBeVisible()
      userCreated = true

      // Search directly for the created record to stay independent of existing rows/pagination
      await page.getByLabel('Search users').fill(testUsername)
      const createdRow = page.getByTestId(`user-row-${testUsername}`)
      await expect(createdRow).toBeVisible()
      await expect(createdRow).toContainText('Technician')
      await expect(createdRow).toContainText('Active')
      await expect(createdRow).not.toContainText(initialPassword)

      // Edit user details and promote/change role to Auditor
      await page.getByTestId(`user-edit-button-${testUsername}`).click()
      const editDialog = page.getByRole('dialog')
      await expect(
        editDialog.getByRole('heading', { name: `Edit User · ${testUsername}` })
      ).toBeVisible()
      await editDialog.getByLabel('Role').selectOption('AUDITOR')
      await editDialog.getByLabel('Last Name').fill('AuditorUpdated')
      await editDialog.getByRole('button', { name: 'Save Changes' }).click()
      await expect(editDialog).not.toBeVisible()

      await expect(createdRow).toContainText('Auditor')
      await expect(createdRow).toContainText('AuditorUpdated')

      // Reset user password
      await page.getByTestId(`user-password-button-${testUsername}`).click()
      const resetDialog = page.getByRole('dialog')
      await expect(
        resetDialog.getByRole('heading', {
          name: `Reset Password · ${testUsername}`,
        })
      ).toBeVisible()
      await resetDialog
        .getByLabel('New Password', { exact: true })
        .fill(updatedPassword)
      await resetDialog
        .getByLabel('Confirm New Password', { exact: true })
        .fill(updatedPassword)
      await resetDialog.getByRole('button', { name: 'Reset Password' }).click()
      await expect(resetDialog).not.toBeVisible()

      // Deactivate user (also cleans up test access safely while preserving audit trail)
      await page.getByTestId(`user-status-button-${testUsername}`).click()
      const statusDialog = page.getByRole('dialog')
      await expect(
        statusDialog.getByRole('heading', {
          name: `Deactivate Account · ${testUsername}`,
        })
      ).toBeVisible()
      await statusDialog
        .getByRole('button', { name: 'Confirm Deactivation' })
        .click()
      await expect(statusDialog).not.toBeVisible()
      userDeactivated = true

      await expect(createdRow).toContainText('Inactive')
      await expect(
        page.getByTestId(`user-status-button-${testUsername}`)
      ).toContainText('Activate')
    } finally {
      if (userCreated && !userDeactivated && !page.isClosed()) {
        try {
          const statusBtn = page.getByTestId(
            `user-status-button-${testUsername}`
          )
          if (
            (await statusBtn.count()) > 0 &&
            (await statusBtn.textContent())?.includes('Deactivate')
          ) {
            await statusBtn.click()
            await page
              .getByRole('dialog')
              .getByRole('button', { name: 'Confirm Deactivation' })
              .click()
          }
        } catch {
          // Best-effort cleanup only
        }
      }
    }
  })
})
