function normalizeApiBase(raw?: string): string {
  const cleaned = (raw || 'https://trustmarket-oppt.onrender.com/api/v1')
    .trim()
    .replace(/\/+$/, '')
  if (!cleaned) return 'https://trustmarket-oppt.onrender.com/api/v1'
  return /\/api\/v\d+$/i.test(cleaned) ? cleaned : `${cleaned}/api/v1`
}

export const API_BASE = normalizeApiBase(import.meta.env.VITE_API_URL as string | undefined)
export const BACKEND_ORIGIN = API_BASE.replace(/\/api\/v\d+$/i, '')

/**
 * Zero localStorage architecture:
 * Auth uses HttpOnly Secure cookies from the backend + in-memory Bearer token fallback
 * for cross-origin browsers that restrict third-party cookies.
 */
let memoryAccessToken: string | null = null
let memoryRefreshToken: string | null = null

let inFlightCount = 0
const busyListeners = new Set<(busy: boolean) => void>()

function setInFlightDelta(delta: number) {
  inFlightCount = Math.max(0, inFlightCount + delta)
  const busy = inFlightCount > 0
  busyListeners.forEach((fn) => fn(busy))
}

export function subscribeApiBusy(cb: (busy: boolean) => void): () => void {
  busyListeners.add(cb)
  cb(inFlightCount > 0)
  return () => {
    busyListeners.delete(cb)
  }
}

export function purgeLegacyLocalStorage() {
  try {
    const toDelete: string[] = []
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k && k.startsWith('trustmarket')) {
        toDelete.push(k)
      }
    }
    toDelete.forEach((k) => window.localStorage.removeItem(k))
  } catch {
    // ignore storage errors
  }
}

export function getAccessToken(): string | null {
  return memoryAccessToken
}

export function getRefreshToken(): string | null {
  return memoryRefreshToken
}

export function setTokens(accessToken: string | null, refreshToken?: string | null) {
  memoryAccessToken = accessToken || null
  if (refreshToken !== undefined) {
    memoryRefreshToken = refreshToken || null
  }
}

export function clearTokens() {
  memoryAccessToken = null
  memoryRefreshToken = null
}

interface ApiEnvelope<T> {
  success: boolean
  statusCode: number
  message: string
  data: T
}

let refreshPromise: Promise<string | null> | null = null

async function tryRefreshTokens(): Promise<string | null> {
  if (refreshPromise) return refreshPromise
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh-token`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memoryRefreshToken ? { refreshToken: memoryRefreshToken } : {}),
      })
      if (!res.ok) {
        clearTokens()
        return null
      }
      const json = (await res.json()) as ApiEnvelope<{
        accessToken: string
        refreshToken: string
      }>
      if (json.data?.accessToken) {
        setTokens(json.data.accessToken, json.data.refreshToken)
        return json.data.accessToken
      }
      return null
    } catch {
      return null
    } finally {
      refreshPromise = null
    }
  })()
  return refreshPromise
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<{ ok: boolean; status: number; message: string; data?: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }
  if (memoryAccessToken) headers.Authorization = `Bearer ${memoryAccessToken}`

  setInFlightDelta(1)
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    })

    // Auto-refresh JWT on 401 once
    if (
      res.status === 401 &&
      retry &&
      !path.includes('/auth/login') &&
      !path.includes('/auth/register') &&
      !path.includes('/auth/refresh-token')
    ) {
      const nextToken = await tryRefreshTokens()
      if (nextToken) {
        return apiRequest<T>(path, options, false)
      }
    }

    const json = (await res.json().catch(() => ({}))) as Partial<ApiEnvelope<T>>
    return {
      ok: res.ok && json.success !== false,
      status: res.status,
      message: json.message || (res.ok ? 'OK' : 'Request failed'),
      data: json.data,
    }
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'Backend server unreachable. Please wait a moment and try again.',
    }
  } finally {
    setInFlightDelta(-1)
  }
}

export interface HealthResult {
  online: boolean
  database: 'connected' | 'disconnected' | 'unknown'
  latencyMs: number
  emailProvider?: string
  emailConfigured?: boolean
}

export async function checkBackendHealth(): Promise<HealthResult> {
  const start = performance.now()
  try {
    const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' })
    const latencyMs = Math.round(performance.now() - start)
    const json = (await res.json().catch(() => ({}))) as {
      status?: string
      database?: string
      emailProvider?: string
      emailConfigured?: boolean
    }
    return {
      online: res.ok && json.status === 'connected',
      database: json.database === 'connected' ? 'connected' : 'disconnected',
      latencyMs,
      emailProvider: json.emailProvider,
      emailConfigured: json.emailConfigured,
    }
  } catch {
    return {
      online: false,
      database: 'unknown',
      latencyMs: Math.round(performance.now() - start),
    }
  }
}

// Convenience endpoint helpers (all 7 backend modules)
export const api = {
  health: checkBackendHealth,
  auth: {
    register: (body: Record<string, unknown>) =>
      apiRequest<{
        user: Record<string, unknown>
        requiresEmailVerification: boolean
        emailSent: boolean
        emailProvider?: string
        emailError?: string
        accessToken?: string
        refreshToken?: string
      }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }, false),
    verifyEmail: (email: string, otp: string) =>
      apiRequest<{ user: Record<string, unknown>; accessToken: string; refreshToken: string }>(
        '/auth/verify-email',
        { method: 'POST', body: JSON.stringify({ email, otp }) },
        false,
      ),
    resendOtp: (email: string) =>
      apiRequest<{
        alreadyVerified?: boolean
        emailSent?: boolean
        emailProvider?: string
        emailError?: string
      }>('/auth/resend-otp', { method: 'POST', body: JSON.stringify({ email }) }, false),
    login: (email: string, password: string) =>
      apiRequest<{ user: Record<string, unknown>; accessToken: string; refreshToken: string }>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify({ email, password }) },
        false,
      ),
    logout: () => apiRequest<null>('/auth/logout', { method: 'POST' }, false),
    me: () => apiRequest<Record<string, unknown>>('/auth/me'),
    refresh: tryRefreshTokens,
  },
  users: {
    search: (q = '') => apiRequest<Record<string, unknown>[]>(`/users/search?q=${encodeURIComponent(q)}`),
    getPublic: (idOrUsername: string) =>
      apiRequest<Record<string, unknown>>(`/users/${encodeURIComponent(idOrUsername)}`),
    adminList: () => apiRequest<Record<string, unknown>[]>('/users'),
  },
  verifications: {
    submit: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>('/verifications/submit', { method: 'POST', body: JSON.stringify(body) }),
    mine: () => apiRequest<Record<string, unknown>[]>('/verifications/me'),
    adminList: () => apiRequest<Record<string, unknown>[]>('/verifications'),
    govCheck: (id: string) =>
      apiRequest<Record<string, unknown>>(`/verifications/${id}/gov-check`, { method: 'POST' }),
    decision: (id: string, decision: 'APPROVE' | 'REJECT', adminNote?: string) =>
      apiRequest<Record<string, unknown>>(`/verifications/${id}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision, adminNote }),
      }),
  },
  rooms: {
    create: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>('/rooms', { method: 'POST', body: JSON.stringify(body) }),
    openList: () => apiRequest<Record<string, unknown>[]>('/rooms/open'),
    mine: () => apiRequest<Record<string, unknown>[]>('/rooms/mine'),
    get: (codeOrId: string) =>
      apiRequest<Record<string, unknown>>(`/rooms/${encodeURIComponent(codeOrId)}`),
    entrySelfie: (id: string, selfieUrl: string) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/entry-selfie`, {
        method: 'POST',
        body: JSON.stringify({ selfieUrl }),
      }),
    lock: (id: string) => apiRequest<Record<string, unknown>>(`/rooms/${id}/lock`, { method: 'PATCH' }),
    pay: (id: string, paymentMethod: string, paymentRef: string) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentMethod, paymentRef }),
      }),
    deliver: (id: string, body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/deliver`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    reveal: (id: string) => apiRequest<Record<string, unknown>>(`/rooms/${id}/reveal`, { method: 'POST' }),
    expire: (id: string) => apiRequest<Record<string, unknown>>(`/rooms/${id}/expire`, { method: 'POST' }),
    toggleCheck: (id: string, itemId: string) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/checklist/${itemId}`, { method: 'PATCH' }),
    confirm: (id: string, rating: number, comment: string) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      }),
    sendMessage: (id: string, body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>(`/rooms/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    deleteDraft: (id: string) => apiRequest<Record<string, unknown>>(`/rooms/${id}`, { method: 'DELETE' }),
  },
  notifications: {
    invite: (roomIdOrCode: string, targetIdOrUsername: string) =>
      apiRequest<Record<string, unknown>>('/notifications/invite', {
        method: 'POST',
        body: JSON.stringify({ roomIdOrCode, targetIdOrUsername }),
      }),
    mine: () => apiRequest<Record<string, unknown>[]>('/notifications/mine'),
    markRead: (id: string) =>
      apiRequest<Record<string, unknown>>(`/notifications/${id}/read`, { method: 'PATCH' }),
  },
  disputes: {
    create: (body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>('/disputes', { method: 'POST', body: JSON.stringify(body) }),
    mine: () => apiRequest<Record<string, unknown>[]>('/disputes/mine'),
    adminList: () => apiRequest<Record<string, unknown>[]>('/disputes'),
    addEvidence: (id: string, body: Record<string, unknown>) =>
      apiRequest<Record<string, unknown>>(`/disputes/${id}/evidence`, {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    resolve: (id: string, resolution: string, adminNote?: string) =>
      apiRequest<Record<string, unknown>>(`/disputes/${id}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ resolution, adminNote }),
      }),
  },
  admin: {
    overview: () => apiRequest<Record<string, number>>('/admin/overview'),
    strike: (userId: string, reason: string) =>
      apiRequest<Record<string, unknown>>(`/admin/users/${userId}/strike`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    freeze: (userId: string) =>
      apiRequest<Record<string, unknown>>(`/admin/users/${userId}/freeze`, { method: 'POST' }),
    unfreeze: (userId: string, resetStrikes = false) =>
      apiRequest<Record<string, unknown>>(`/admin/users/${userId}/unfreeze`, {
        method: 'POST',
        body: JSON.stringify({ resetStrikes }),
      }),
    legalReport: (disputeId: string) =>
      apiRequest<Record<string, unknown>>(`/admin/disputes/${disputeId}/legal-report`),
    auditLogs: () => apiRequest<Record<string, unknown>[]>('/admin/audit-logs'),
  },
}
