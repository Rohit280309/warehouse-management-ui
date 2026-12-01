import { expect, test, type Page, type Route } from '@playwright/test'

import { signInViaUi } from './helpers/auth.ts'
import { getAuditorCredentials } from './helpers/env.ts'

interface MockPalletItem {
  id: string
  pallet_number: string
  barcode: string
  product_name: string
  quantity: number
  location: string | null
  location_code: string | null
  is_in_warehouse: boolean
  created_at: string
  updated_at: string
}

interface MockMovementItem {
  id: string
  pallet_id: string
  pallet_number: string
  barcode: string
  operation: 'LOAD' | 'UNLOAD'
  source_location: string
  source_location_code: string
  destination_location: string
  destination_location_code: string
  shuttle: string
  shuttle_identifier: string
  performed_by: string
  performed_by_username: string
  created_at: string
}

function buildMockPallets(total: number): MockPalletItem[] {
  return Array.from({ length: total }, (_, index) => {
    const seq = index + 1
    const code = `B${((index % 5) + 1).toString()}`
    const inWarehouse = seq % 2 === 1
    const iso = new Date(Date.UTC(2026, 10, 30, 12, total - index)).toISOString()
    return {
      id: `pg-pal-${seq}`,
      pallet_number: `PLT-PG-${String(seq).padStart(3, '0')}`,
      barcode: `BAR-PG-${String(seq).padStart(3, '0')}`,
      product_name: `Pagination Valve ${seq}`,
      quantity: seq * 10,
      location: inWarehouse ? `loc-${code}` : null,
      location_code: inWarehouse ? code : null,
      is_in_warehouse: inWarehouse,
      created_at: iso,
      updated_at: iso,
    }
  })
}

function buildMockMovements(total: number): MockMovementItem[] {
  return Array.from({ length: total }, (_, index) => {
    const seq = index + 1
    const isLoad = seq % 2 === 1
    const bay = `C${((index % 5) + 1).toString()}`
    const shuttle = seq % 3 === 0 ? 'SH-002' : 'SH-001'
    const operator = seq % 4 === 0 ? 'e2e_admin' : 'e2e_tech'
    const iso = new Date(Date.UTC(2026, 10, 30, 14, total - index)).toISOString()
    return {
      id: `pg-mov-${seq}`,
      pallet_id: `pg-pal-${seq}`,
      pallet_number: `PLT-MV-${String(seq).padStart(3, '0')}`,
      barcode: `BAR-MV-${String(seq).padStart(3, '0')}`,
      operation: isLoad ? 'LOAD' : 'UNLOAD',
      source_location: isLoad ? 'loc-A1' : `loc-${bay}`,
      source_location_code: isLoad ? 'A1' : bay,
      destination_location: isLoad ? `loc-${bay}` : 'loc-A1',
      destination_location_code: isLoad ? bay : 'A1',
      shuttle: shuttle === 'SH-001' ? 'sh-1' : 'sh-2',
      shuttle_identifier: shuttle,
      performed_by: operator === 'e2e_admin' ? 'u-admin' : 'u-tech',
      performed_by_username: operator,
      created_at: iso,
    }
  })
}

function sortRecords<T extends object>(
  items: readonly T[],
  ordering: string | null,
  defaultField: keyof T
): T[] {
  const raw = ordering || `-${String(defaultField)}`
  const desc = raw.startsWith('-')
  const field = (desc ? raw.slice(1) : raw) as keyof T

  return [...items].sort((a, b) => {
    const av = a[field]
    const bv = b[field]
    const cmp =
      typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av ?? '').localeCompare(String(bv ?? ''), undefined, {
            numeric: true,
          })
    return desc ? -cmp : cmp
  })
}

async function fulfillPaginatedResponse<T extends object>(
  route: Route,
  url: URL,
  filteredItems: readonly T[],
  summary: Record<string, unknown>
): Promise<void> {
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'))
  const pageSize = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get('page_size') ?? '10'))
  )
  const totalCount = filteredItems.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))

  if (page > totalPages) {
    await route.fulfill({
      status: 404,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Invalid page.' }),
    })
    return
  }

  const start = (page - 1) * pageSize
  const results = filteredItems.slice(start, start + pageSize)
  const buildPageUrl = (targetPage: number) => {
    const nextUrl = new URL(url.toString())
    nextUrl.searchParams.set('page', String(targetPage))
    return nextUrl.toString()
  }

  await route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      count: totalCount,
      next: page < totalPages ? buildPageUrl(page + 1) : null,
      previous: page > 1 ? buildPageUrl(page - 1) : null,
      summary,
      results,
    }),
  })
}

async function installPalletPaginationRoute(page: Page): Promise<URL[]> {
  const allPallets = buildMockPallets(25)
  const recordedUrls: URL[] = []
  const summary = {
    total_pallets: allPallets.length,
    in_warehouse_count: allPallets.filter((p) => p.is_in_warehouse).length,
    unloaded_count: allPallets.filter((p) => !p.is_in_warehouse).length,
    total_quantity: allPallets.reduce((sum, p) => sum + p.quantity, 0),
  }

  await page.route('**/api/v1/pallets/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' || !url.pathname.endsWith('/api/v1/pallets/')) {
      await route.continue()
      return
    }

    recordedUrls.push(url)

    let filtered = [...allPallets]
    const inWarehouseParam = url.searchParams.get('in_warehouse')
    if (inWarehouseParam === 'true') {
      filtered = filtered.filter((p) => p.is_in_warehouse)
    } else if (inWarehouseParam === 'false') {
      filtered = filtered.filter((p) => !p.is_in_warehouse)
    }

    const search = url.searchParams.get('search')?.trim().toLowerCase() ?? ''
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.pallet_number.toLowerCase().includes(search) ||
          p.barcode.toLowerCase().includes(search) ||
          p.product_name.toLowerCase().includes(search)
      )
    }

    const sorted = sortRecords(
      filtered,
      url.searchParams.get('ordering'),
      'created_at'
    )
    await fulfillPaginatedResponse(route, url, sorted, summary)
  })

  return recordedUrls
}

async function installMovementPaginationRoute(page: Page): Promise<URL[]> {
  const allMovements = buildMockMovements(24)
  const recordedUrls: URL[] = []
  const summary = {
    total: allMovements.length,
    load_count: allMovements.filter((m) => m.operation === 'LOAD').length,
    unload_count: allMovements.filter((m) => m.operation === 'UNLOAD').length,
    today_count: allMovements.length,
    shuttle_options: ['SH-001', 'SH-002'],
    operator_options: ['e2e_admin', 'e2e_tech'],
  }

  await page.route('**/api/v1/pallets/movements/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (
      request.method() !== 'GET' ||
      !url.pathname.endsWith('/api/v1/pallets/movements/')
    ) {
      await route.continue()
      return
    }

    recordedUrls.push(url)

    let filtered = [...allMovements]
    const operation = url.searchParams.get('operation')
    if (operation === 'LOAD' || operation === 'UNLOAD') {
      filtered = filtered.filter((m) => m.operation === operation)
    }

    const palletNumber =
      url.searchParams.get('pallet_number')?.trim().toLowerCase() ?? ''
    if (palletNumber) {
      filtered = filtered.filter((m) =>
        m.pallet_number.toLowerCase().includes(palletNumber)
      )
    }

    const shuttleIdentifier = url.searchParams.get('shuttle_identifier')
    if (shuttleIdentifier) {
      filtered = filtered.filter(
        (m) => m.shuttle_identifier === shuttleIdentifier
      )
    }

    const operator = url.searchParams.get('operator')
    if (operator) {
      filtered = filtered.filter((m) => m.performed_by_username === operator)
    }

    const sorted = sortRecords(
      filtered,
      url.searchParams.get('ordering'),
      'created_at'
    )
    await fulfillPaginatedResponse(route, url, sorted, summary)
  })

  return recordedUrls
}

test.describe('Pallets and Movement History Pagination', () => {
  test('Pallets screen paginates across pages, updates page size, sorts on server, and resets page on filter change', async ({
    page,
  }) => {
    const auditor = getAuditorCredentials()
    await signInViaUi(page, auditor)

    const recordedUrls = await installPalletPaginationRoute(page)
    await page.getByTestId('sidebar-nav-pallets').click()
    await page.waitForURL((url) => url.pathname === '/pallets')
    await expect(
      page.getByRole('heading', { name: 'Pallets', exact: true })
    ).toBeVisible()

    // Page 1 of 3 (default 10 rows per page)
    await expect(page.getByText('Showing 1–10 of 25 pallets')).toBeVisible()
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await expect(page.getByText('PLT-PG-001', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-PG-010', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-PG-011', { exact: true })).toHaveCount(0)

    const prevButton = page.getByRole('button', { name: 'Previous page' })
    const nextButton = page.getByRole('button', { name: 'Next page' })
    await expect(prevButton).toBeDisabled()
    await expect(nextButton).toBeEnabled()

    // Page 2
    await nextButton.click()
    await expect(page.getByText('Showing 11–20 of 25 pallets')).toBeVisible()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()
    await expect(page.getByText('PLT-PG-011', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-PG-020', { exact: true })).toBeVisible()
    await expect(prevButton).toBeEnabled()

    // Page 3 (final partial page)
    await nextButton.click()
    await expect(page.getByText('Showing 21–25 of 25 pallets')).toBeVisible()
    await expect(page.getByText('Page 3 of 3')).toBeVisible()
    await expect(page.getByText('PLT-PG-025', { exact: true })).toBeVisible()
    await expect(nextButton).toBeDisabled()

    // Previous back to Page 2
    await prevButton.click()
    await expect(page.getByText('Showing 11–20 of 25 pallets')).toBeVisible()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()

    // Increasing page size to 25 resets to Page 1 and renders all 25 rows without client clipping
    await page.locator('#pallet-page-size').selectOption('25')
    await expect(page.getByText('Showing 1–25 of 25 pallets')).toBeVisible()
    await expect(page.getByText('Page 1 of 1')).toBeVisible()
    await expect(page.getByText('PLT-PG-001', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-PG-025', { exact: true })).toBeVisible()

    // Server sorting triggers ordering parameter
    await page.getByRole('button', { name: 'Pallet Number' }).click()
    await expect
      .poll(() => recordedUrls.at(-1)?.searchParams.get('ordering'))
      .toBe('pallet_number')

    // Switch back to 10/page, go to Page 2, then filter to confirm page resets to 1 while summary persists
    await page.locator('#pallet-page-size').selectOption('10')
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await nextButton.click()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()

    await page
      .getByRole('group', { name: 'Filter pallets by storage status' })
      .getByRole('button', { name: /In Warehouse/i })
      .click()
    await expect(page.getByText('Showing 1–10 of 13 pallets')).toBeVisible()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    expect(recordedUrls.at(-1)?.searchParams.get('page')).toBe('1')
    expect(recordedUrls.at(-1)?.searchParams.get('in_warehouse')).toBe('true')
  })

  test('Movement History screen paginates across pages, updates page size, sorts on server, and resets page on filter change', async ({
    page,
  }) => {
    const auditor = getAuditorCredentials()
    await signInViaUi(page, auditor)

    const recordedUrls = await installMovementPaginationRoute(page)
    await page.getByTestId('sidebar-nav-movement-history').click()
    await page.waitForURL((url) => url.pathname === '/movement-history')
    await expect(
      page.getByRole('heading', { name: 'Movement History', exact: true })
    ).toBeVisible()

    // Page 1 of 3 (default 10 rows per page)
    await expect(page.getByText('Showing 1–10 of 24 movements')).toBeVisible()
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await expect(page.getByText('PLT-MV-001', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-MV-010', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-MV-011', { exact: true })).toHaveCount(0)

    const prevButton = page.getByRole('button', { name: 'Previous page' })
    const nextButton = page.getByRole('button', { name: 'Next page' })
    await expect(prevButton).toBeDisabled()
    await expect(nextButton).toBeEnabled()

    // Page 2
    await nextButton.click()
    await expect(page.getByText('Showing 11–20 of 24 movements')).toBeVisible()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()
    await expect(page.getByText('PLT-MV-011', { exact: true })).toBeVisible()
    await expect(prevButton).toBeEnabled()

    // Page 3
    await nextButton.click()
    await expect(page.getByText('Showing 21–24 of 24 movements')).toBeVisible()
    await expect(page.getByText('Page 3 of 3')).toBeVisible()
    await expect(page.getByText('PLT-MV-024', { exact: true })).toBeVisible()
    await expect(nextButton).toBeDisabled()

    // Previous back to Page 2
    await prevButton.click()
    await expect(page.getByText('Showing 11–20 of 24 movements')).toBeVisible()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()

    // Changing Rows per page to 25 resets to Page 1 and displays all 24 movements
    await page.locator('#movement-page-size').selectOption('25')
    await expect(page.getByText('Showing 1–24 of 24 movements')).toBeVisible()
    await expect(page.getByText('Page 1 of 1')).toBeVisible()
    await expect(page.getByText('PLT-MV-001', { exact: true })).toBeVisible()
    await expect(page.getByText('PLT-MV-024', { exact: true })).toBeVisible()

    // Server sorting triggers ordering parameter
    await page.getByRole('button', { name: 'Pallet Number' }).click()
    await expect
      .poll(() => recordedUrls.at(-1)?.searchParams.get('ordering'))
      .toBe('pallet_number')

    // Switch back to 10/page, navigate to Page 2, then filter by LOAD to confirm reset to Page 1
    await page.locator('#movement-page-size').selectOption('10')
    await expect(page.getByText('Page 1 of 3')).toBeVisible()
    await nextButton.click()
    await expect(page.getByText('Page 2 of 3')).toBeVisible()

    await page
      .getByRole('group', { name: 'Filter movements by operation type' })
      .getByRole('button', { name: /^LOAD/i })
      .click()
    await expect(page.getByText('Showing 1–10 of 12 movements')).toBeVisible()
    await expect(page.getByText('Page 1 of 2')).toBeVisible()
    expect(recordedUrls.at(-1)?.searchParams.get('page')).toBe('1')
    expect(recordedUrls.at(-1)?.searchParams.get('operation')).toBe('LOAD')
  })
})
