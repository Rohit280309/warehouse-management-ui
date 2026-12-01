import { expect, type Page } from '@playwright/test'

export interface LoadPalletFormInput {
  locationCode: string
  palletNumber: string
  barcode: string
  productName: string
  quantity: number
}

export function generateUniquePalletInput(locationCode: string): LoadPalletFormInput {
  const token = `${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, '0')}`
  return {
    locationCode,
    palletNumber: `E2E-PLT-${token}`,
    barcode: `E2E-BAR-${token}`,
    productName: `E2E Automated Bearings ${token}`,
    quantity: 12,
  }
}

export async function openWarehouseViaSidebar(page: Page): Promise<void> {
  await page.getByTestId('sidebar-nav-warehouse').click()
  await page.waitForURL((url) => url.pathname === '/warehouse')
  await expect(
    page.getByRole('heading', { name: 'Warehouse', exact: true })
  ).toBeVisible()
  await expect(page.getByText('5×5 Warehouse Floor Map')).toBeVisible()
  await expect(page.getByTestId('warehouse-cell-A1')).toHaveAttribute(
    'data-location-type',
    'TRANSFER'
  )
}

/**
 * Ensures an empty storage location is ready before executing a test workflow.
 * Uses the preferred code if available, otherwise picks another empty bay or
 * clears the preferred bay via UI unload if all bays were left occupied.
 */
export async function ensureEmptyStorageBay(
  page: Page,
  preferredCode = 'E5'
): Promise<string> {
  const preferredCell = page.getByTestId(`warehouse-cell-${preferredCode}`)
  await expect(preferredCell).toBeVisible()

  const preferredOccupied = await preferredCell.getAttribute('data-occupied')
  if (preferredOccupied === 'false') {
    return preferredCode
  }

  const anyEmptyCell = page
    .locator('[data-testid^="warehouse-cell-"][data-location-type="STORAGE"][data-occupied="false"]')
    .first()
  if ((await anyEmptyCell.count()) > 0) {
    const code = await anyEmptyCell.getAttribute('data-location-code')
    if (code) {
      return code
    }
  }

  await unloadPalletViaUi(page, preferredCode)
  return preferredCode
}

export async function loadPalletViaUi(
  page: Page,
  input: LoadPalletFormInput
): Promise<void> {
  const cell = page.getByTestId(`warehouse-cell-${input.locationCode}`)
  await expect(cell).toHaveAttribute('data-occupied', 'false')
  await cell.click()

  const detailPanel = page.getByTestId('location-detail-panel')
  await expect(detailPanel).toContainText(input.locationCode)
  await expect(detailPanel.getByTestId('location-detail-status')).toHaveText(
    'Available'
  )

  await detailPanel.getByTestId('load-pallet-button').click()

  const dialog = page.getByRole('dialog')
  await expect(
    dialog.getByRole('heading', {
      name: `Load Pallet into ${input.locationCode}`,
    })
  ).toBeVisible()

  await dialog.getByLabel('Pallet Number').fill(input.palletNumber)
  await dialog.getByLabel('Barcode').fill(input.barcode)
  await dialog.getByLabel('Product Name').fill(input.productName)
  await dialog.getByLabel('Quantity').fill(String(input.quantity))
  await dialog.getByRole('button', { name: 'Confirm Load' }).click()

  await expect(dialog).not.toBeVisible()
  await expect(cell).toHaveAttribute('data-occupied', 'true')
  await expect(cell).toContainText(input.palletNumber)
  await expect(detailPanel.getByTestId('location-detail-status')).toHaveText(
    'Occupied'
  )
  await expect(detailPanel).toContainText(input.palletNumber)
}

export async function unloadPalletViaUi(
  page: Page,
  locationCode: string,
  expectedPalletNumber?: string
): Promise<void> {
  const cell = page.getByTestId(`warehouse-cell-${locationCode}`)
  await expect(cell).toHaveAttribute('data-occupied', 'true')
  await cell.click()

  const detailPanel = page.getByTestId('location-detail-panel')
  await expect(detailPanel.getByTestId('location-detail-status')).toHaveText(
    'Occupied'
  )
  if (expectedPalletNumber) {
    await expect(detailPanel).toContainText(expectedPalletNumber)
  }

  await detailPanel.getByTestId('unload-pallet-button').click()

  const dialog = page.getByRole('dialog')
  await expect(
    dialog.getByRole('heading', {
      name: `Unload Pallet from ${locationCode}`,
    })
  ).toBeVisible()
  await dialog.getByRole('button', { name: 'Confirm Unload' }).click()

  await expect(dialog).not.toBeVisible()
  await expect(cell).toHaveAttribute('data-occupied', 'false')
  await expect(cell).toContainText('Available')
  await expect(detailPanel.getByTestId('location-detail-status')).toHaveText(
    'Available'
  )
}

export async function cleanupOccupiedBayViaUi(
  page: Page,
  locationCode: string
): Promise<void> {
  try {
    if (page.isClosed()) {
      return
    }
    const cell = page.getByTestId(`warehouse-cell-${locationCode}`)
    if ((await cell.count()) === 0) {
      return
    }
    const occupied = await cell.getAttribute('data-occupied')
    if (occupied === 'true') {
      await unloadPalletViaUi(page, locationCode)
    }
  } catch {
    // Best-effort cleanup only
  }
}

