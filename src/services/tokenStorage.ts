const REFRESH_TOKEN_KEY = 'wms_refresh_token'

let inMemoryAccessToken: string | null = null

export function getAccessToken(): string | null {
  return inMemoryAccessToken
}

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') {
    return null
  }
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setRefreshToken(token: string | null): void {
  if (typeof window === 'undefined') {
    return
  }
  try {
    if (token) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(REFRESH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export function setTokens(access: string, refresh?: string): void {
  setAccessToken(access)
  if (refresh !== undefined) {
    setRefreshToken(refresh)
  }
}

export function clearTokens(): void {
  inMemoryAccessToken = null
  setRefreshToken(null)
}

export const REFRESH_STORAGE_EVENT_KEY = REFRESH_TOKEN_KEY
