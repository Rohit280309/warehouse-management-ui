import { expect, type Page } from '@playwright/test'

import type { RoleCredentials } from './env.ts'

export async function signInViaUi(
  page: Page,
  credentials: RoleCredentials
): Promise<void> {
  await page.goto('/login')
  await expect(page.getByText('Sign in to your account')).toBeVisible()

  await page.getByLabel('Username').fill(credentials.username)
  await page.getByLabel('Password', { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  const alertLocator = page.getByRole('alert')
  await Promise.race([
    page.waitForURL((url) => url.pathname === '/'),
    alertLocator.waitFor({ state: 'visible' }).then(async () => {
      const msg = (await alertLocator.textContent())?.trim() || 'Unknown login error'
      throw new Error(`Sign-in failed for "${credentials.username}": ${msg}`)
    }),
  ])
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
}

export async function signOutViaUi(page: Page): Promise<void> {
  await page.getByTestId('user-menu-trigger').click()
  await page.getByTestId('user-menu-logout').click()

  await page.waitForURL((url) => url.pathname === '/login')
  await expect(page.getByText('Sign in to your account')).toBeVisible()
}
