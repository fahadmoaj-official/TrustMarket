import { Check, Copy, Database, RefreshCw, Server } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { API_BASE, BACKEND_ORIGIN, checkBackendHealth, type HealthResult } from '../lib/api'

/**
 * Clickable live Backend & Database connection indicator pill.
 * Polls GET /api/v1/health every 15 seconds and opens a compact popover
 * showing the exact connected backend URL, DB status, and latency.
 */
export function BackendStatusIndicator() {
  const [health, setHealth] = useState<HealthResult | null>(null)
  const [open, setOpen] = useState(false)
  const [checking, setChecking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [lastChecked, setLastChecked] = useState<string>('')
  const wrapRef = useRef<HTMLDivElement | null>(null)

  const ping = useCallback(async () => {
    setChecking(true)
    const res = await checkBackendHealth()
    setHealth(res)
    setLastChecked(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    setChecking(false)
  }, [])

  useEffect(() => {
    const initial = window.setTimeout(() => void ping(), 0)
    const timer = window.setInterval(() => void ping(), 15000)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
    }
  }, [ping])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const isOnline = Boolean(health?.online && health.database === 'connected')

  const copyUrl = () => {
    void navigator.clipboard?.writeText(API_BASE).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className={`api-status-pill ${health === null ? 'checking' : isOnline ? 'online' : 'offline'}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Backend connection status"
        style={{ cursor: 'pointer' }}
      >
        <span className="api-status-dot" />
        <span className="api-status-text">
          {health === null ? 'API...' : isOnline ? 'API Live' : 'API Offline'}
        </span>
      </button>

      {open && (
        <div className="api-status-popover" role="dialog" aria-label="Backend connection details">
          <div className="api-popover-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Server size={15} color={isOnline ? '#047857' : '#b91c1c'} />
              <strong>{isOnline ? 'Backend Connected' : health === null ? 'Checking Backend...' : 'Backend Unreachable'}</strong>
            </div>
            <span className={`pill ${isOnline ? 'pill-green' : 'pill-danger'}`} style={{ fontSize: '0.68rem' }}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="api-popover-body">
            <div>
              <span className="api-meta-label">Connected Server</span>
              <div className="api-url-box">
                <a
                  href={BACKEND_ORIGIN}
                  target="_blank"
                  rel="noreferrer"
                  className="mono"
                  style={{ fontSize: '0.73rem', color: 'var(--green-800)', wordBreak: 'break-all' }}
                >
                  {API_BASE}
                </a>
                <button
                  type="button"
                  onClick={copyUrl}
                  title="Copy API URL"
                  style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)', display: 'grid', placeItems: 'center', flexShrink: 0 }}
                >
                  {copied ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="api-popover-grid">
              <div className="api-stat">
                <span className="api-meta-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Database size={11} /> Database
                </span>
                <strong style={{ color: health?.database === 'connected' ? '#047857' : '#b91c1c' }}>
                  {health?.database === 'connected' ? 'PostgreSQL OK' : health?.database ?? 'Checking'}
                </strong>
              </div>
              <div className="api-stat">
                <span className="api-meta-label">Latency</span>
                <strong className="mono">{health ? `${health.latencyMs} ms` : '—'}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 4 }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                {lastChecked ? `Checked at ${lastChecked}` : 'Not checked yet'}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void ping()}
                disabled={checking}
                style={{ padding: '5px 10px', fontSize: '0.74rem' }}
              >
                <RefreshCw size={12} className={checking ? 'spin-icon' : ''} />
                {checking ? 'Pinging...' : 'Ping Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
