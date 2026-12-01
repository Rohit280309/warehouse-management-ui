import { expect, test } from '@playwright/test'

import { signInViaUi } from './helpers/auth.ts'
import { getTechnicianCredentials } from './helpers/env.ts'
import {
  cleanupOccupiedBayViaUi,
  ensureEmptyStorageBay,
  generateUniquePalletInput,
  loadPalletViaUi,
  openWarehouseViaSidebar,
  unloadPalletViaUi,
} from './helpers/warehouse.ts'

test.describe('Technician Warehouse Pallet Operations', () => {
  test('Technician can load a new pallet into an empty storage bay and unload it back to A1', async ({
    page,
  }) => {
    const technician = getTechnicianCredentials()
    await signInViaUi(page, technician)
    await openWarehouseViaSidebar(page)

    const targetBayCode = await ensureEmptyStorageBay(page, 'E5')
    const palletInput = generateUniquePalletInput(targetBayCode)

    try {
      await loadPalletViaUi(page, palletInput)

      const detailPanel = page.getByTestId('location-detail-panel')
      await expect(detailPanel).toContainText(palletInput.barcode)
      await expect(detailPanel).toContainText(palletInput.productName)
      await expect(detailPanel).toContainText(String(palletInput.quantity))

      await unloadPalletViaUi(page, targetBayCode, palletInput.palletNumber)
      await expect(detailPanel.getByTestId('load-pallet-button')).toBeVisible()
    } finally {
      await cleanupOccupiedBayViaUi(page, targetBayCode)
    }
  })
})
