import { expect, test } from '@playwright/test'

import { signInViaUi } from './helpers/auth.ts'
import {
  getAdminCredentials,
  getTechnicianCredentials,
} from './helpers/env.ts'
import {
  cleanupOccupiedBayViaUi,
  ensureEmptyStorageBay,
  generateUniquePalletInput,
  loadPalletViaUi,
  openWarehouseViaSidebar,
  unloadPalletViaUi,
} from './helpers/warehouse.ts'

test.describe('Cross-session Warehouse Synchronization', () => {
  test('Admin observes Technician pallet load and unload within 5 seconds across independent browser contexts', async ({
    browser,
  }) => {
    const admin = getAdminCredentials()
    const technician = getTechnicianCredentials()

    const adminContext = await browser.newContext()
    const techContext = await browser.newContext()

    const adminPage = await adminContext.newPage()
    const techPage = await techContext.newPage()

    let targetBayCode: string | null = null

    try {
      // Context 1: Admin logs in and opens Warehouse
      await signInViaUi(adminPage, admin)
      await openWarehouseViaSidebar(adminPage)

      // Context 2: Technician logs in in a separate context and opens Warehouse
      await signInViaUi(techPage, technician)
      await openWarehouseViaSidebar(techPage)

      // Prepare an initially empty seeded storage bay
      targetBayCode = await ensureEmptyStorageBay(techPage, 'E4')

      // Verify Admin also sees the location empty and selects it to observe bay details
      const adminCell = adminPage.getByTestId(`warehouse-cell-${targetBayCode}`)
      await expect(adminCell).toHaveAttribute('data-occupied', 'false', {
        timeout: 5_000,
      })
      await adminCell.click()

      const adminDetailPanel = adminPage.getByTestId('location-detail-panel')
      await expect(
        adminDetailPanel.getByTestId('location-detail-status')
      ).toHaveText('Available')

      // Polling pauses when document.visibilityState === 'hidden'; confirm both contexts are visible
      expect(await adminPage.evaluate(() => document.visibilityState)).toBe(
        'visible'
      )
      expect(await techPage.evaluate(() => document.visibilityState)).toBe(
        'visible'
      )

      // Technician loads a pallet through the UI
      const palletInput = generateUniquePalletInput(targetBayCode)
      await loadPalletViaUi(techPage, palletInput)

      // Admin must see the location become occupied within 5 seconds via automatic polling
      await expect(adminCell).toHaveAttribute('data-occupied', 'true', {
        timeout: 5_000,
      })
      await expect(adminCell).toContainText(palletInput.palletNumber, {
        timeout: 5_000,
      })
      await expect(
        adminDetailPanel.getByTestId('location-detail-status')
      ).toHaveText('Occupied', { timeout: 5_000 })
      await expect(adminDetailPanel).toContainText(palletInput.palletNumber, {
        timeout: 5_000,
      })

      // Technician unloads the pallet through the UI
      await unloadPalletViaUi(techPage, targetBayCode, palletInput.palletNumber)

      // Admin must see the location become available again within 5 seconds
      await expect(adminCell).toHaveAttribute('data-occupied', 'false', {
        timeout: 5_000,
      })
      await expect(adminCell).toContainText('Available', { timeout: 5_000 })
      await expect(
        adminDetailPanel.getByTestId('location-detail-status')
      ).toHaveText('Available', { timeout: 5_000 })
    } finally {
      if (targetBayCode) {
        await cleanupOccupiedBayViaUi(techPage, targetBayCode)
      }
      await adminContext.close()
      await techContext.close()
    }
  })
})
