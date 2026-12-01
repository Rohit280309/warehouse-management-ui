import { useEffect, useRef, type RefObject } from 'react'

export interface UseVisibilityPollingOptions {
  intervalMs: number
  isFetchingRef: RefObject<boolean>
  onPoll: () => void
  resetKey?: unknown
  enabled?: boolean
}

function isDocumentHidden(): boolean {
  return (
    typeof document !== 'undefined' && document.visibilityState === 'hidden'
  )
}

/**
 * Schedules non-overlapping polling timers that pause when the document tab
 * is hidden and trigger an immediate refresh when the tab becomes visible.
 */
export function useVisibilityPolling({
  intervalMs,
  isFetchingRef,
  onPoll,
  resetKey,
  enabled = true,
}: UseVisibilityPollingOptions): void {
  const onPollRef = useRef(onPoll)

  useEffect(() => {
    onPollRef.current = onPoll
  }, [onPoll])

  useEffect(() => {
    if (!enabled || intervalMs <= 0) {
      return
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null
    let isActive = true

    const clearTimer = () => {
      if (timeoutId !== null) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
    }

    const scheduleNext = () => {
      clearTimer()
      if (!isActive || isDocumentHidden()) {
        return
      }

      timeoutId = setTimeout(() => {
        timeoutId = null
        if (!isActive || isDocumentHidden()) {
          return
        }

        if (isFetchingRef.current) {
          scheduleNext()
          return
        }

        onPollRef.current()
      }, intervalMs)
    }

    const handleVisibilityChange = () => {
      if (!isActive) {
        return
      }

      if (isDocumentHidden()) {
        clearTimer()
        return
      }

      clearTimer()
      if (!isFetchingRef.current) {
        onPollRef.current()
      } else {
        scheduleNext()
      }
    }

    scheduleNext()

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }

    return () => {
      isActive = false
      clearTimer()
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }
  }, [enabled, intervalMs, isFetchingRef, resetKey])
}
