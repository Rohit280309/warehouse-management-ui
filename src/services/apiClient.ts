import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  getSessionEpoch,
  setTokens,
} from '@/services/tokenStorage'
import type { RefreshTokenResponse } from '@/types/auth'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(
  /\/+$/,
  ''
)

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuth?: boolean
}

export type RefreshSessionResult =
  | { status: 'success'; access: string }
  | { status: 'invalid' }
  | { status: 'aborted' }
  | { status: 'transient_error'; message: string }

export class ApiError extends Error {
  status: number
  code?: string
  fieldErrors?: Record<string, string[]>

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string
      fieldErrors?: Record<string, string[]>
    }
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = options?.code
    this.fieldErrors = options?.fieldErrors
  }
}

let unauthorizedHandler: (() => void) | null = null
let activeRefresh: {
  epoch: number
  promise: Promise<RefreshSessionResult>
} | null = null

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler
}

function getFallbackOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return 'http://localhost'
}

function getTrustedApiOrigin(): string {
  try {
    return new URL(API_BASE_URL || '/', getFallbackOrigin()).origin
  } catch {
    return getFallbackOrigin()
  }
}

function resolveRequestTarget(path: string): {
  url: string
  isTrustedOrigin: boolean
} {
  const trustedOrigin = getTrustedApiOrigin()

  if (path.startsWith('//')) {
    const parsed = new URL(path, trustedOrigin)
    return {
      url: parsed.toString(),
      isTrustedOrigin: parsed.origin === trustedOrigin,
    }
  }

  if (path.startsWith('http://') || path.startsWith('https://')) {
    const parsed = new URL(path)
    return {
      url: parsed.toString(),
      isTrustedOrigin: parsed.origin === trustedOrigin,
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const combined = `${API_BASE_URL}${normalizedPath}`
  const parsed = new URL(combined, trustedOrigin)

  return {
    url: combined,
    isTrustedOrigin: parsed.origin === trustedOrigin,
  }
}

function isInvalidTokenStatus(status: number): boolean {
  return status === 400 || status === 401
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    (typeof FormData !== 'undefined' && body instanceof FormData) ||
    (typeof Blob !== 'undefined' && body instanceof Blob) ||
    (typeof URLSearchParams !== 'undefined' &&
      body instanceof URLSearchParams) ||
    (typeof ArrayBuffer !== 'undefined' &&
      (body instanceof ArrayBuffer || ArrayBuffer.isView(body))) ||
    typeof body === 'string'
  )
}

function parseErrorPayload(
  payload: unknown,
  status: number
): {
  message: string
  code?: string
  fieldErrors?: Record<string, string[]>
} {
  if (typeof payload === 'string' && payload.trim().length > 0) {
    return { message: payload }
  }

  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    const code = typeof record.code === 'string' ? record.code : undefined

    if (
      Array.isArray(record.non_field_errors) &&
      record.non_field_errors.length > 0
    ) {
      const messages = record.non_field_errors.filter(
        (item): item is string => typeof item === 'string'
      )
      if (messages.length > 0) {
        return { message: messages.join(' '), code }
      }
    }

    if (typeof record.detail === 'string' && record.detail.trim().length > 0) {
      return { message: record.detail, code }
    }

    const fieldErrors: Record<string, string[]> = {}
    const flatMessages: string[] = []

    for (const [key, value] of Object.entries(record)) {
      if (key === 'code') continue
      if (Array.isArray(value)) {
        const strList = value.filter(
          (entry): entry is string => typeof entry === 'string'
        )
        if (strList.length > 0) {
          fieldErrors[key] = strList
          flatMessages.push(`${key}: ${strList.join(' ')}`)
        }
      } else if (typeof value === 'string' && value.trim().length > 0) {
        fieldErrors[key] = [value]
        flatMessages.push(`${key}: ${value}`)
      }
    }

    if (flatMessages.length > 0) {
      return {
        message: flatMessages.join(' '),
        code,
        fieldErrors,
      }
    }
  }

  if (status === 401) {
    return { message: 'Your session has expired. Please sign in again.' }
  }
  if (status === 403) {
    return { message: 'You do not have permission to perform this action.' }
  }
  return { message: `Request failed with status ${status}.` }
}

async function parseJsonSafely(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    const text = await response.text()
    return text || null
  }
  try {
    return await response.json()
  } catch {
    return null
  }
}

async function withCrossTabRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks.request('wms_token_refresh_lock', fn)
  }
  return fn()
}

/**
 * Refreshes the in-memory access token using the stored refresh token.
 * Deduplicates concurrent refreshes in-tab, serializes across tabs via Web Locks
 * when available, prevents stale refreshes from resurrecting a logged-out session,
 * and distinguishes invalid tokens (400/401) from transient network/5xx errors.
 */
export async function refreshSessionAccessToken(): Promise<RefreshSessionResult> {
  const startEpoch = getSessionEpoch()

  if (activeRefresh && activeRefresh.epoch === startEpoch) {
    return activeRefresh.promise
  }

  if (!getRefreshToken()) {
    clearTokens()
    return { status: 'invalid' }
  }

  const { url, isTrustedOrigin } = resolveRequestTarget('/api/v1/auth/refresh/')
  if (!isTrustedOrigin) {
    return {
      status: 'transient_error',
      message: 'Refresh endpoint resolved to an untrusted origin.',
    }
  }

  const promise = withCrossTabRefreshLock(
    async (): Promise<RefreshSessionResult> => {
      if (getSessionEpoch() !== startEpoch) {
        return { status: 'aborted' }
      }

      // Re-read inside the lock so if another tab rotated the refresh token,
      // this tab sends the latest refresh token from localStorage.
      const latestRefresh = getRefreshToken()
      if (!latestRefresh) {
        clearTokens()
        return { status: 'invalid' }
      }

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh: latestRefresh }),
        })

        if (getSessionEpoch() !== startEpoch) {
          return { status: 'aborted' }
        }

        if (!response.ok) {
          if (isInvalidTokenStatus(response.status)) {
            clearTokens()
            unauthorizedHandler?.()
            return { status: 'invalid' }
          }

          return {
            status: 'transient_error',
            message: `Authentication server unavailable (HTTP ${response.status}).`,
          }
        }

        const data = (await parseJsonSafely(
          response
        )) as RefreshTokenResponse | null

        if (getSessionEpoch() !== startEpoch) {
          return { status: 'aborted' }
        }

        if (!data?.access) {
          return {
            status: 'transient_error',
            message: 'Unexpected response from authentication server.',
          }
        }

        setTokens(data.access, data.refresh)
        return { status: 'success', access: data.access }
      } catch {
        if (getSessionEpoch() !== startEpoch) {
          return { status: 'aborted' }
        }
        return {
          status: 'transient_error',
          message: 'Unable to reach the authentication server.',
        }
      } finally {
        if (activeRefresh?.promise === promise) {
          activeRefresh = null
        }
      }
    }
  )

  activeRefresh = { epoch: startEpoch, promise }
  return promise
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, skipAuth = false, headers: customHeaders, ...rest } = options
  const { url, isTrustedOrigin } = resolveRequestTarget(path)

  if (!skipAuth && !isTrustedOrigin) {
    throw new ApiError(
      'Refusing to send authentication credentials to an external URL.',
      0
    )
  }

  const rawBody = body !== undefined && isRawBody(body)
  const serializedBody =
    body === undefined ? undefined : rawBody ? body : JSON.stringify(body)

  const makeHeaders = (tokenOverride?: string | null) => {
    const headers = new Headers(customHeaders)
    if (!isTrustedOrigin) {
      headers.delete('Authorization')
    }
    if (body !== undefined && !rawBody && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    if (!skipAuth && isTrustedOrigin) {
      const token = tokenOverride ?? getAccessToken()
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
    }
    return headers
  }

  const sentAccessToken =
    !skipAuth && isTrustedOrigin ? getAccessToken() : null

  let response = await fetch(url, {
    ...rest,
    headers: makeHeaders(sentAccessToken),
    body: serializedBody,
  })

  if (response.status === 401 && !skipAuth && isTrustedOrigin) {
    const currentAccessToken = getAccessToken()

    // If another request already refreshed the access token while this one was
    // in flight, retry once with the newer token without triggering another refresh.
    if (
      sentAccessToken !== null &&
      currentAccessToken !== null &&
      currentAccessToken !== sentAccessToken
    ) {
      response = await fetch(url, {
        ...rest,
        headers: makeHeaders(currentAccessToken),
        body: serializedBody,
      })
    }

    if (response.status === 401 && getRefreshToken()) {
      const refreshResult = await refreshSessionAccessToken()

      if (refreshResult.status === 'success') {
        response = await fetch(url, {
          ...rest,
          headers: makeHeaders(refreshResult.access),
          body: serializedBody,
        })
      } else if (refreshResult.status === 'transient_error') {
        throw new ApiError(refreshResult.message, 503)
      }
    }
  }

  const payload = await parseJsonSafely(response)

  if (!response.ok) {
    const parsed = parseErrorPayload(payload, response.status)
    throw new ApiError(parsed.message, response.status, {
      code: parsed.code,
      fieldErrors: parsed.fieldErrors,
    })
  }

  return payload as T
}
