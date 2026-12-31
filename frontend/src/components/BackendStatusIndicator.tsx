import { useEffect, useState } from 'react'
import { checkBackendHealth, type HealthResult } from '../lib/api'

/**
 * Live Backend & Database connection indicator pill.
 * Polls GET /api/v1/health every 12 seconds.
 */
export function BackendStatusIndicator() {
  const [health, setHealth] = useState<HealthResult | null>(null)

  useEffect(() => {
    let active = true
    const ping = async () => {
      const res = await checkBackendHealth()
      if (active) setHealth(res)
    }
    void ping()
    const timer = window.setInterval(() => void ping(), 12000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const isOnline = Boolean(health?.online && health.database === 'connected')

  return (
    <span
      className={`api-status-pill ${health === null ? 'checking' : isOnline ? 'online' : 'offline'}`}
      title={
        health === null
          ? 'Checking TrustMarket backend connection...'
          : isOnline
            ? `Backend & PostgreSQL Connected (${health.latencyMs}ms)`
            : 'Backend API offline — using local demo fallback'
      }
      aria-live="polite"
    >
      <span className="api-status-dot" />
      <span className="api-status-text">
        {health === null
          ? 'API...'
          : isOnline
            ? `API Live`
            : 'API Offline'}
      </span>
    </span>
  )
}
