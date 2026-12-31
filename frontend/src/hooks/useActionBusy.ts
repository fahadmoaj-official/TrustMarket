import { useCallback, useState } from 'react'

/**
 * Tracks per-button async server action state so every CRUD button can show
 * a crisp spinner icon and prevent duplicate requests.
 */
export function useActionBusy() {
  const [busyKey, setBusyKey] = useState<string | null>(null)

  const run = useCallback(async <T,>(key: string, fn: () => Promise<T>): Promise<T | undefined> => {
    setBusyKey(key)
    try {
      return await fn()
    } finally {
      setBusyKey((prev) => (prev === key ? null : prev))
    }
  }, [])

  const isBusy = useCallback((key: string) => busyKey === key, [busyKey])

  return { busyKey, isBusy, run }
}
