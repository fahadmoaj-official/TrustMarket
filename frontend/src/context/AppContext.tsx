import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { toast as sonnerToast } from 'sonner'
import type { Lang } from '../data/i18n'
import {
  DEMO_ACCOUNTS,
  INITIAL_USER,
  SEED_AUDIT_LOGS,
  SEED_DISPUTES,
  SEED_NOTIFICATIONS,
  SEED_ROOMS,
  SEED_VERIFICATIONS,
  formatBDT,
  generateRoomCode,
} from '../data/seed'
import { api, clearTokens, getAccessToken, setTokens } from '../lib/api'
import type {
  DealRoom,
  DisputeResolution,
  EvidenceItem,
  NavRoute,
  NotificationItem,
  ReviewItem,
  UserProfile,
  VerificationSubmission,
} from '../types'
import {
  AppContext,
  type AppState,
  type CreateRoomPayload,
  type SubmitIdentityPayload,
  type ToastType,
} from './useApp'

const STORAGE_KEY = 'trustmarket_tx_layer_v6'
const CHANNEL_NAME = 'trustmarket_live_sync_v6'

function defaultState(): AppState {
  return {
    isAuthenticated: false,
    user: INITIAL_USER,
    accounts: DEMO_ACCOUNTS,
    rooms: SEED_ROOMS,
    activeRoomId: 'TM-TKT-309',
    disputes: SEED_DISPUTES,
    verifications: SEED_VERIFICATIONS,
    notifications: SEED_NOTIFICATIONS,
    auditLogs: SEED_AUDIT_LOGS,
    lang: 'en',
  }
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>
      if (parsed.accounts && parsed.rooms) {
        return { ...defaultState(), ...parsed }
      }
    }
  } catch {
    // ignore storage errors
  }
  return defaultState()
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

function nowLabel(): string {
  return new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function computeReliabilityScore(u: UserProfile): number {
  const totalTx = u.reliability.successfulSales + u.reliability.successfulPurchases
  if (totalTx === 0) return u.verificationStatus === 'verified' ? 80 : 0
  const disputeRate = u.reliability.disputeCount / Math.max(1, totalTx)
  const refundRate = u.reliability.refundCount / Math.max(1, totalTx)
  const ratingBonus = (u.reliability.avgRating / 5) * 18
  const ageBonus = Math.min(10, u.reliability.accountAgeMonths * 0.5)
  const strikePenalty = u.strikes * 14
  const raw = 76 + ratingBonus + ageBonus - disputeRate * 40 - refundRate * 30 - strikePenalty
  return Math.max(15, Math.min(100, Math.round(raw)))
}

function mapBackendUser(raw: Record<string, unknown>, fallback?: UserProfile): UserProfile {
  const createdAt = raw.createdAt ? new Date(String(raw.createdAt)) : new Date()
  const months = Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30)))
  const roleStr = String(raw.role || fallback?.role || 'USER').toLowerCase()
  const vStatus = String(raw.verificationStatus || fallback?.verificationStatus || 'UNVERIFIED').toLowerCase() as UserProfile['verificationStatus']
  const aState = String(raw.accountState || fallback?.accountState || 'ACTIVE').toLowerCase() === 'frozen' ? 'frozen' : 'active'

  return {
    id: String(raw.id || fallback?.id || ''),
    username: String(raw.username || fallback?.username || 'user'),
    name: String(raw.name || fallback?.name || 'User'),
    email: String(raw.email || fallback?.email || ''),
    phone: String(raw.phone || fallback?.phone || ''),
    city: String(raw.city || fallback?.city || 'Dhaka'),
    role: roleStr === 'admin' ? 'admin' : 'user',
    password: fallback?.password,
    onlineNow: Boolean(raw.onlineNow ?? true),
    accountState: aState,
    strikes: Number(raw.strikes ?? fallback?.strikes ?? 0),
    strikeReasons: Array.isArray(raw.strikeLogs)
      ? (raw.strikeLogs as Record<string, unknown>[]).map((s) => `Strike ${String(s.strikeNum)}: ${String(s.reason)}`)
      : fallback?.strikeReasons ?? [],
    nidFull: String(raw.nidFull || fallback?.nidFull || 'Not submitted'),
    nidMasked: String(raw.nidMasked || fallback?.nidMasked || 'Not submitted'),
    verificationStatus: vStatus,
    verifiedAt: raw.verifiedAt ? new Date(String(raw.verifiedAt)).toLocaleDateString('en-GB') : fallback?.verifiedAt,
    joinedAt: createdAt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    lastActive: 'Online now',
    reliability: {
      score: Number(raw.reliabilityScore ?? fallback?.reliability.score ?? 0),
      successfulSales: Number(raw.successfulSales ?? fallback?.reliability.successfulSales ?? 0),
      successfulPurchases: Number(raw.successfulPurchases ?? fallback?.reliability.successfulPurchases ?? 0),
      disputeCount: Number(raw.disputeCount ?? fallback?.reliability.disputeCount ?? 0),
      refundCount: Number(raw.refundCount ?? fallback?.reliability.refundCount ?? 0),
      verifiedReviewsCount: Number(raw.verifiedReviewsCount ?? fallback?.reliability.verifiedReviewsCount ?? 0),
      avgRating: Number(raw.avgRating ?? fallback?.reliability.avgRating ?? 0),
      accountAgeMonths: months,
      accountAgeLabel: months >= 12 ? `${Math.floor(months / 12)} yr ${months % 12} mo` : months > 0 ? `${months} mo` : '< 1 mo',
    },
    reviews: fallback?.reviews ?? [],
  }
}

function isRoomLockedPrivate(room: DealRoom): boolean {
  return room.status !== 'proposal_draft'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [route, setRoute] = useState<NavRoute>('home')
  const [toast] = useState<string | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const applyingRemoteRef = useRef(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', state.lang)
  }, [state.lang])

  // On app load: restore live JWT session from backend (/auth/me) & sync public profiles
  useEffect(() => {
    let active = true
    async function hydrateFromBackend() {
      // Public user profiles sync
      const pubRes = await api.users.search('')
      if (active && pubRes.ok && Array.isArray(pubRes.data) && pubRes.data.length > 0) {
        setState((prev) => {
          const seenEmails = new Set<string>()
          const merged = pubRes.data!.map((u) => {
            const emailLower = String(u.email || '').toLowerCase()
            if (emailLower) seenEmails.add(emailLower)
            const existing = prev.accounts.find(
              (a) => a.email.toLowerCase() === emailLower || a.id === u.id,
            )
            return mapBackendUser(u, existing)
          })
          // Keep local demo accounts not returned by public search (e.g. Admin)
          const preserved = prev.accounts.filter(
            (a) => !seenEmails.has(a.email.toLowerCase()),
          )
          return { ...prev, accounts: [...preserved, ...merged] }
        })
      }

      // Restore JWT session if token exists
      if (getAccessToken()) {
        const meRes = await api.auth.me()
        if (active && meRes.ok && meRes.data) {
          const liveUser = mapBackendUser(meRes.data)
          setState((prev) => ({
            ...prev,
            isAuthenticated: true,
            user: liveUser,
          }))
          // Load private notifications
          const notifRes = await api.notifications.mine()
          if (active && notifRes.ok && Array.isArray(notifRes.data)) {
            const mappedNotifs: NotificationItem[] = notifRes.data.map((n) => ({
              id: String(n.id),
              toUserId: String(n.toUserId),
              fromName: String(n.fromName || 'TrustMarket'),
              type: String(n.type || 'SYSTEM').toLowerCase() as NotificationItem['type'],
              title: String(n.title || ''),
              message: String(n.message || ''),
              roomId: n.roomCode ? String(n.roomCode) : undefined,
              read: Boolean(n.read),
              createdAt: n.createdAt ? new Date(String(n.createdAt)).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '',
            }))
            setState((prev) => ({ ...prev, notifications: mappedNotifs.length ? mappedNotifs : prev.notifications }))
          }
          // Admin: pull live users, KYC queue, audit logs
          if (liveUser.role === 'admin') {
            const [usersRes, kycRes, logsRes] = await Promise.all([
              api.users.adminList(),
              api.verifications.adminList(),
              api.admin.auditLogs(),
            ])
            if (active && usersRes.ok && Array.isArray(usersRes.data)) {
              setState((prev) => ({
                ...prev,
                accounts: usersRes.data!.map((u) => mapBackendUser(u)),
              }))
            }
            if (active && kycRes.ok && Array.isArray(kycRes.data)) {
              setState((prev) => ({
                ...prev,
                verifications: kycRes.data!.map((v) => ({
                  id: String(v.id),
                  userId: String(v.userId),
                  userName: String(v.fullName),
                  email: String(v.email),
                  phone: String(v.phone),
                  city: String(v.city),
                  nidNumber: String(v.nidNumber),
                  nidFrontCaptured: true,
                  nidBackCaptured: true,
                  nidFrontPreview: String(v.nidFrontUrl || '').startsWith('data:') ? String(v.nidFrontUrl) : undefined,
                  nidBackPreview: String(v.nidBackUrl || '').startsWith('data:') ? String(v.nidBackUrl) : undefined,
                  selfieCaptured: true,
                  selfiePreview: String(v.selfieCenterUrl || '').startsWith('data:') ? String(v.selfieCenterUrl) : undefined,
                  faceLeftPreview: String(v.selfieLeftUrl || '').startsWith('data:') ? String(v.selfieLeftUrl) : undefined,
                  faceRightPreview: String(v.selfieRightUrl || '').startsWith('data:') ? String(v.selfieRightUrl) : undefined,
                  livenessChecks: Array.isArray(v.livenessChecks) ? (v.livenessChecks as string[]) : [],
                  matchScore: Number(v.matchScore ?? 98),
                  govApiStatus: String(v.govApiStatus || 'MATCHED').toLowerCase() as VerificationSubmission['govApiStatus'],
                  govApiRef: v.govApiRef ? String(v.govApiRef) : undefined,
                  status: String(v.status || 'PENDING').toLowerCase() === 'verified' ? 'approved' : (String(v.status || 'PENDING').toLowerCase() as VerificationSubmission['status']),
                  submittedAt: v.createdAt ? new Date(String(v.createdAt)).toLocaleString('en-GB') : '',
                  slaHours: '24–48h SLA',
                })),
              }))
            }
            if (active && logsRes.ok && Array.isArray(logsRes.data)) {
              setState((prev) => ({
                ...prev,
                auditLogs: logsRes.data!.map((l) => ({
                  id: String(l.id),
                  actor: String(l.actorName || 'System'),
                  action: String(l.action || ''),
                  target: String(l.target || ''),
                  category: (String(l.category || 'security') as 'escrow'),
                  timestamp: l.createdAt ? new Date(String(l.createdAt)).toLocaleString('en-GB') : '',
                })),
              }))
            }
          }
        }
      }
    }
    void hydrateFromBackend()
    return () => {
      active = false
    }
  }, [])

  // Cross-tab BroadcastChannel instant sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      channelRef.current = ch
      ch.onmessage = (event) => {
        const incoming = event.data as Partial<AppState> | undefined
        if (!incoming?.rooms) return
        applyingRemoteRef.current = true
        setState((prev) => {
          const syncedSelf = incoming.accounts?.find((a) => a.id === prev.user.id)
          return {
            ...prev,
            rooms: incoming.rooms ?? prev.rooms,
            disputes: incoming.disputes ?? prev.disputes,
            verifications: incoming.verifications ?? prev.verifications,
            notifications: incoming.notifications ?? prev.notifications,
            accounts: incoming.accounts ?? prev.accounts,
            auditLogs: incoming.auditLogs ?? prev.auditLogs,
            user: syncedSelf && prev.isAuthenticated ? syncedSelf : prev.user,
          }
        })
      }
      return () => {
        ch.close()
        channelRef.current = null
      }
    }
    return undefined
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota limits
    }
    if (applyingRemoteRef.current) {
      applyingRemoteRef.current = false
      return
    }
    channelRef.current?.postMessage({
      rooms: state.rooms,
      disputes: state.disputes,
      verifications: state.verifications,
      notifications: state.notifications,
      accounts: state.accounts,
      auditLogs: state.auditLogs,
    })
  }, [state])

  const showToast = useCallback((msg: string, type?: ToastType) => {
    if (type) {
      sonnerToast[type](msg)
      return
    }
    const lower = msg.toLowerCase()
    if (/(frozen|wrong|incorrect|invalid|failed|not found|rejected|error|blocked|expired|closed permanently|cannot)/.test(lower)) {
      sonnerToast.error(msg)
    } else if (/(please log in|only the buyer|complete e-kyc|strike|warning|locked)/.test(lower)) {
      sonnerToast.warning(msg)
    } else {
      sonnerToast.success(msg)
    }
  }, [])

  const setLang = useCallback((lang: Lang) => setState((prev) => ({ ...prev, lang })), [])

  const navigate = useCallback((next: NavRoute) => {
    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const canAccessRoom = useCallback(
    (room: DealRoom) => {
      if (!isRoomLockedPrivate(room)) return true
      if (!state.isAuthenticated) return false
      if (state.user.role === 'admin') return true
      return state.user.id === room.sellerId || state.user.id === room.buyerId
    },
    [state.isAuthenticated, state.user.id, state.user.role],
  )

  const openRoom = useCallback(
    (roomId: string) => {
      const room = state.rooms.find((r) => r.id === roomId)
      if (!room) return { ok: false, error: 'Room not found.' }
      if (!state.isAuthenticated) {
        const msg = 'Please log in first to enter a Deal Room.'
        showToast(msg)
        setRoute('login')
        return { ok: false, error: msg }
      }
      if (state.user.accountState === 'frozen') {
        const msg = 'Your account is frozen.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      if (state.user.role !== 'admin' && state.user.verificationStatus !== 'verified') {
        const msg = 'Complete Identity Verification (e-KYC) in your Dashboard before entering any Deal Room.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      if (!canAccessRoom(room)) {
        const msg = 'This room is locked. Only the Buyer and Seller can enter.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      setState((prev) => ({ ...prev, activeRoomId: roomId }))
      setRoute('room')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      // Background sync from backend API
      void api.rooms.get(roomId)
      return { ok: true }
    },
    [state.rooms, state.isAuthenticated, state.user, canAccessRoom, showToast],
  )

  const joinRoomByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase()
      const room = state.rooms.find((r) => r.id.toUpperCase() === normalized)
      if (!room) return { ok: false, error: `Room "${normalized}" not found. Try TM-TKT-309.` }
      return openRoom(room.id)
    },
    [state.rooms, openRoom],
  )

  const login = useCallback(
    (email: string, password: string) => {
      const norm = email.trim().toLowerCase()
      const match = state.accounts.find((a) => a.email.toLowerCase() === norm)
      if (!match) {
        const error = 'Account not found. Click a quick demo login below.'
        sonnerToast.error(error)
        return { ok: false, error }
      }
      if (match.password && match.password !== password.trim()) {
        const error = 'Wrong password.'
        sonnerToast.error(error)
        return { ok: false, error }
      }
      if (match.accountState === 'frozen') {
        const error = 'This account is frozen by Admin.'
        sonnerToast.error(error)
        return { ok: false, error }
      }

      // Optimistic login + live JWT Access/Refresh Token exchange in background!
      const activeUser: UserProfile = { ...match, onlineNow: true, lastActive: 'Online now' }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: activeUser,
        accounts: prev.accounts.map((a) => (a.id === match.id ? activeUser : a)),
      }))
      showToast(`Signed in as ${match.name}!`)
      setRoute('dashboard')

      void api.auth.login(norm, password.trim()).then((res) => {
        if (res.ok && res.data?.accessToken) {
          setTokens(res.data.accessToken, res.data.refreshToken)
          if (res.data.user) {
            const liveUser = mapBackendUser(res.data.user, activeUser)
            setState((prev) => ({
              ...prev,
              user: liveUser,
              accounts: prev.accounts.map((a) => (a.email === liveUser.email ? liveUser : a)),
            }))
          }
        }
      })

      return { ok: true }
    },
    [state.accounts, showToast],
  )

  const registerAccount = useCallback(
    (payload: { name: string; email: string; phone: string; city: string; password: string }) => {
      const email = payload.email.trim().toLowerCase()
      if (state.accounts.some((a) => a.email.toLowerCase() === email)) {
        return { ok: false, error: 'Email already exists.' }
      }
      const id = `USR-${Math.floor(1000 + Math.random() * 8999)}`
      const username = payload.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || `user${Math.floor(10 + Math.random() * 89)}`
      const created: UserProfile = {
        id,
        username,
        name: payload.name.trim(),
        email,
        phone: payload.phone.trim(),
        city: payload.city,
        role: 'user',
        password: payload.password,
        onlineNow: true,
        accountState: 'active',
        strikes: 0,
        strikeReasons: [],
        nidFull: 'Not submitted',
        nidMasked: 'Not submitted',
        verificationStatus: 'unverified',
        joinedAt: nowLabel(),
        lastActive: 'Online now',
        reliability: {
          score: 0,
          successfulSales: 0,
          successfulPurchases: 0,
          disputeCount: 0,
          refundCount: 0,
          verifiedReviewsCount: 0,
          avgRating: 0,
          accountAgeMonths: 0,
          accountAgeLabel: 'New',
        },
        reviews: [],
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: created,
        accounts: [created, ...prev.accounts],
      }))
      showToast('Account verified & created! Complete e-KYC in your Dashboard.')
      setRoute('dashboard')
      return { ok: true }
    },
    [state.accounts, showToast],
  )

  const logout = useCallback(() => {
    void api.auth.logout()
    clearTokens()
    const leavingId = state.user.id
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: INITIAL_USER,
      accounts: prev.accounts.map((a) =>
        a.id === leavingId ? { ...a, onlineNow: false, lastActive: 'Just left' } : a,
      ),
    }))
    setRoute('home')
    showToast('Signed out safely.')
  }, [state.user.id, showToast])

  const submitIdentityVerification = useCallback(
    (payload: SubmitIdentityPayload) => {
      const id = `VER-${Math.floor(300 + Math.random() * 699)}`
      const fullNid = payload.nidNumber.trim()
      const masked = fullNid.length >= 4 ? `•••• •••• •••• ${fullNid.slice(-4)}` : '••••'
      const submission: VerificationSubmission = {
        id,
        userId: state.user.id,
        userName: payload.name,
        email: payload.email,
        phone: payload.phone,
        city: payload.city,
        nidNumber: fullNid,
        nidFrontCaptured: true,
        nidBackCaptured: true,
        nidFrontPreview: payload.nidFrontPreview,
        nidBackPreview: payload.nidBackPreview,
        selfieCaptured: true,
        selfiePreview: payload.selfiePreview,
        faceLeftPreview: payload.faceLeftPreview,
        faceRightPreview: payload.faceRightPreview,
        livenessChecks: payload.livenessChecks,
        matchScore: Number((96.8 + Math.random() * 2.8).toFixed(1)),
        govApiStatus: 'checking',
        govApiRef: `BD-NID-${Math.floor(100000 + Math.random() * 899999)}`,
        status: 'pending',
        submittedAt: nowLabel(),
        slaHours: '24–48h SLA',
      }
      setState((prev) => {
        const updatedUser: UserProfile = {
          ...prev.user,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          city: payload.city,
          nidFull: fullNid,
          nidMasked: masked,
          verificationStatus: 'pending',
        }
        return {
          ...prev,
          user: updatedUser,
          accounts: prev.accounts.map((a) => (a.id === prev.user.id ? updatedUser : a)),
          verifications: [submission, ...prev.verifications],
        }
      })

      void api.verifications.submit({
        fullName: payload.name,
        email: payload.email,
        phone: payload.phone,
        city: payload.city,
        nidNumber: fullNid,
        nidFrontUrl: payload.nidFrontPreview || 'sim://nid-front',
        nidBackUrl: payload.nidBackPreview || 'sim://nid-back',
        selfieCenterUrl: payload.selfiePreview || 'sim://face-center',
        selfieLeftUrl: payload.faceLeftPreview || 'sim://face-left',
        selfieRightUrl: payload.faceRightPreview || 'sim://face-right',
        livenessChecks: payload.livenessChecks,
      })

      window.setTimeout(() => {
        setState((prev) => ({
          ...prev,
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, govApiStatus: 'matched', govApiCheckedAt: nowLabel() } : v,
          ),
        }))
      }, 1800)

      showToast('e-KYC submitted! Admin review takes 24–48 hours.')
      return id
    },
    [state.user.id, showToast],
  )

  const runGovApiCheck = useCallback((verificationId: string) => {
    void api.verifications.govCheck(verificationId)
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((v) =>
        v.id === verificationId ? { ...v, govApiStatus: 'matched', govApiCheckedAt: nowLabel() } : v,
      ),
    }))
    showToast('BD Gov API verified: MATCHED ✓')
  }, [showToast])

  const approveVerification = useCallback((id: string) => {
    void api.verifications.decision(id, 'APPROVE')
    setState((prev) => {
      const target = prev.verifications.find((v) => v.id === id)
      if (!target) return prev
      const patch = (u: UserProfile): UserProfile => {
        if (u.id !== target.userId) return u
        const next: UserProfile = {
          ...u,
          nidFull: target.nidNumber || u.nidFull,
          verificationStatus: 'verified',
          verifiedAt: nowLabel(),
        }
        return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
      }
      return {
        ...prev,
        user: patch(prev.user),
        accounts: prev.accounts.map(patch),
        verifications: prev.verifications.map((v) =>
          v.id === id ? { ...v, status: 'approved', slaHours: 'Approved' } : v,
        ),
        notifications: [
          {
            id: `NOT-${Date.now()}`,
            toUserId: target.userId,
            fromName: 'TrustMarket Admin',
            type: 'system',
            title: 'Identity Verified! ✓',
            message: 'You can now create and join private Deal Rooms.',
            read: false,
            createdAt: nowTime(),
          },
          ...prev.notifications,
        ],
      }
    })
    showToast('User verified & notified!')
  }, [showToast])

  const rejectVerification = useCallback((id: string, note: string) => {
    void api.verifications.decision(id, 'REJECT', note)
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((v) =>
        v.id === id ? { ...v, status: 'rejected', adminNote: note } : v,
      ),
    }))
    showToast('Verification rejected.')
  }, [showToast])

  const issueStrike = useCallback((userId: string, reason: string) => {
    void api.admin.strike(userId, reason)
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === userId)
      if (!target || target.role === 'admin') return prev
      const nextStrikes = Math.min(3, target.strikes + 1)
      const patch = (u: UserProfile): UserProfile => {
        if (u.id !== userId) return u
        const next: UserProfile = {
          ...u,
          strikes: nextStrikes,
          strikeReasons: [...(u.strikeReasons ?? []), `Strike ${nextStrikes}: ${reason}`],
        }
        return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
      }
      return {
        ...prev,
        accounts: prev.accounts.map(patch),
        user: patch(prev.user),
        notifications: [
          {
            id: `NOT-${Date.now()}`,
            toUserId: userId,
            fromName: 'TrustMarket Compliance',
            type: 'warning',
            title: `Strike ${nextStrikes}/3 Issued`,
            message: nextStrikes >= 3 ? `${reason}. Recommended for Permanent Ban.` : `${reason}.`,
            read: false,
            createdAt: nowTime(),
          },
          ...prev.notifications,
        ],
      }
    })
    showToast('Strike issued & saved to backend.')
  }, [showToast])

  const freezeAccountPermanent = useCallback((userId: string) => {
    void api.admin.freeze(userId)
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === userId)
      if (!target || target.role === 'admin') return prev
      return {
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === userId ? { ...a, accountState: 'frozen', onlineNow: false } : a,
        ),
        rooms: prev.rooms.map((r) =>
          (r.sellerId === userId || r.buyerId === userId) && r.status !== 'completed' && r.status !== 'refunded'
            ? { ...r, status: 'held', closedReason: `Account (${target.name}) frozen by Admin.` }
            : r,
        ),
      }
    })
    showToast('Account frozen & active deals held.')
  }, [showToast])

  const unfreezeAccount = useCallback((userId: string, resetStrikes = false) => {
    void api.admin.unfreeze(userId, resetStrikes)
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id !== userId) return a
        const nextStrikes = resetStrikes ? 0 : Math.min(a.strikes, 2)
        const updated: UserProfile = { ...a, accountState: 'active', strikes: nextStrikes }
        return { ...updated, reliability: { ...updated.reliability, score: computeReliabilityScore(updated) } }
      }),
      rooms: prev.rooms.map((r) =>
        (r.sellerId === userId || r.buyerId === userId) && r.status === 'held'
          ? { ...r, status: 'proposal_locked', closedReason: undefined }
          : r,
      ),
    }))
    showToast('Account unlocked & suspension lifted!')
  }, [showToast])

  const sendRoomInvite = useCallback((roomId: string, targetUserId: string) => {
    const target = state.accounts.find((a) => a.id === targetUserId)
    const room = state.rooms.find((r) => r.id === roomId)
    if (!target || !room) return { ok: false, error: 'User or room not found.' }
    void api.notifications.invite(roomId, targetUserId)
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `NOT-${Date.now()}`,
          toUserId: target.id,
          fromName: state.user.name,
          type: 'invite',
          title: `Invited to Deal Room ${room.id}`,
          message: `${state.user.name} invited you to "${room.title}" (${formatBDT(room.price)}).`,
          roomId: room.id,
          read: false,
          createdAt: nowTime(),
        },
        ...prev.notifications,
      ],
    }))
    showToast(`Invite sent to @${target.username}!`)
    return { ok: true }
  }, [state.accounts, state.rooms, state.user.name, showToast])

  const markNotificationRead = useCallback((notifId: string) => {
    void api.notifications.markRead(notifId)
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
    }))
  }, [])

  const createDealRoom = useCallback(
    (payload: CreateRoomPayload, openAfter = true) => {
      if (!state.isAuthenticated) {
        showToast('Please log in first.')
        setRoute('login')
        return null
      }
      if (state.user.role !== 'admin' && state.user.verificationStatus !== 'verified') {
        showToast('Complete e-KYC first before creating a Deal Room.')
        return null
      }
      const id = generateRoomCode(payload.category)
      const room: DealRoom = {
        id,
        category: payload.category,
        title: payload.title,
        price: payload.price,
        deliveryWindow: payload.deliveryWindow,
        durationDays: payload.durationDays || 7,
        validUntilMs: Date.now() + (payload.durationDays || 7) * 24 * 60 * 60 * 1000,
        providerName: 'TrustPay Escrow',
        status: 'proposal_draft',
        sellerId: state.user.id,
        sellerName: state.user.name,
        sellerVerified: true,
        sellerSelfie: payload.sellerSelfie,
        sellerSelfieAt: payload.sellerSelfie ? nowLabel() : undefined,
        inspectionWindowHours: 6,
        buyerId: null,
        buyerName: null,
        buyerVerified: false,
        proposalFields: payload.proposalFields,
        checklist: payload.checklistLabels.map((label, i) => ({ id: `chk-${i}`, label, checked: false })),
        messages: [
          {
            id: `msg-${Date.now()}`,
            senderId: 'SYSTEM',
            senderName: 'TrustMarket',
            senderRole: 'system',
            text: `Room ${id} created. Invite a verified user by @username or share this Room ID.`,
            timestamp: nowTime(),
          },
        ],
        buyerEvidence: [],
        sellerEvidence: [],
        createdAt: nowLabel(),
        updatedAt: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        rooms: [room, ...prev.rooms],
        activeRoomId: id,
      }))
      void api.rooms.create({
        category: payload.category.toUpperCase(),
        title: payload.title,
        price: payload.price,
        deliveryWindow: payload.deliveryWindow,
        durationDays: payload.durationDays,
        proposalFields: payload.proposalFields,
        checklistLabels: payload.checklistLabels,
        sellerSelfieUrl: payload.sellerSelfie,
      })
      if (openAfter) setRoute('room')
      showToast(`Room ${id} created!`)
      return room
    },
    [state.isAuthenticated, state.user, showToast],
  )

  const saveBuyerEntrySelfie = useCallback((roomId: string, selfieDataUrl: string) => {
    void api.rooms.entrySelfie(roomId, selfieDataUrl)
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              buyerId: r.buyerId ?? prev.user.id,
              buyerName: r.buyerName ?? prev.user.name,
              buyerVerified: prev.user.verificationStatus === 'verified',
              buyerSelfie: selfieDataUrl,
              buyerSelfieAt: nowLabel(),
            }
          : r,
      ),
    }))
    showToast('Entry selfie recorded (Admin only).')
  }, [showToast])

  const acceptAndLockProposal = useCallback((roomId: string) => {
    const target = state.rooms.find((r) => r.id === roomId)
    if (!target || state.user.id === target.sellerId) {
      showToast('Only the Buyer can lock this deal.')
      return
    }
    void api.rooms.lock(roomId)
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              status: 'proposal_locked',
              updatedAt: nowLabel(),
              messages: [
                ...r.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId: 'SYSTEM',
                  senderName: 'TrustMarket',
                  senderRole: 'system',
                  text: 'Deal locked! Room is now strictly private to Buyer & Seller.',
                  timestamp: nowTime(),
                },
              ],
            }
          : r,
      ),
    }))
    showToast('Deal locked!')
  }, [state.rooms, state.user.id, showToast])

  const fundEscrow = useCallback((roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => {
    void api.rooms.pay(roomId, method, paymentRef)
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              status: 'escrow_funded',
              paymentMethod: method,
              paymentRef,
              updatedAt: nowLabel(),
              messages: [
                ...r.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId: 'SYSTEM',
                  senderName: 'TrustPay',
                  senderRole: 'system',
                  text: `Money received by TrustPay! ${formatBDT(r.price)} via ${method} (${paymentRef}).`,
                  timestamp: nowTime(),
                },
              ],
            }
          : r,
      ),
    }))
    showToast(`TrustPay received payment via ${method}!`)
  }, [showToast])

  const submitDeliveryProof = useCallback((roomId: string, note: string, fileName: string, previewUrl?: string) => {
    void api.rooms.deliver(roomId, { deliveryNote: note, fileName, previewUrl })
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              status: 'delivered',
              deliveryNote: note,
              deliveryProofFile: fileName,
              deliveryProofPreview: previewUrl,
              deliveryRevealedAt: undefined,
              inspectionWindowHours: 6,
            }
          : r,
      ),
    }))
    showToast('Delivery sent! Protected until Buyer clicks Reveal.')
  }, [showToast])

  const revealDelivery = useCallback((roomId: string) => {
    void api.rooms.reveal(roomId)
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId && !r.deliveryRevealedAt ? { ...r, deliveryRevealedAt: Date.now() } : r,
      ),
    }))
    showToast('Revealed! 6-hour timer started.')
  }, [showToast])

  const autoCloseExpiredRoom = useCallback((roomId: string) => {
    void api.rooms.expire(roomId)
    setState((prev) => {
      const room = prev.rooms.find((r) => r.id === roomId)
      if (!room || room.status !== 'delivered' || !room.deliveryRevealedAt) return prev
      const reason = `6-hour inspection window expired. TrustPay automatically released ${formatBDT(room.price)} to Seller and closed this deal permanently.`
      return {
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId ? { ...r, status: 'completed', autoReleased: true, closedReason: reason, updatedAt: nowLabel() } : r,
        ),
      }
    })
  }, [])

  const fastForwardInspectionExpiry = useCallback((roomId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId ? { ...r, deliveryRevealedAt: Date.now() - 6 * 60 * 60 * 1000 - 2000 } : r,
      ),
    }))
    window.setTimeout(() => autoCloseExpiredRoom(roomId), 200)
  }, [autoCloseExpiredRoom])

  const toggleChecklistItem = useCallback((roomId: string, itemId: string) => {
    void api.rooms.toggleCheck(roomId, itemId)
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? { ...r, checklist: r.checklist.map((c) => (c.id === itemId ? { ...c, checked: !c.checked } : c)) }
          : r,
      ),
    }))
  }, [])

  const confirmAndRelease = useCallback((roomId: string, rating: number, comment: string) => {
    void api.rooms.confirm(roomId, rating, comment)
    setState((prev) => {
      const room = prev.rooms.find((r) => r.id === roomId)
      if (!room) return prev
      const newReview: ReviewItem = {
        id: `REV-${Date.now()}`,
        fromName: room.buyerName ?? prev.user.name,
        fromVerified: true,
        rating,
        comment: comment || 'Verified and confirmed.',
        category: room.category,
        date: 'Today',
      }
      const updateStats = (acc: UserProfile): UserProfile => {
        if (acc.id === room.sellerId) {
          const count = acc.reliability.verifiedReviewsCount + 1
          const avg = Number(((acc.reliability.avgRating * acc.reliability.verifiedReviewsCount + rating) / count).toFixed(1))
          const next: UserProfile = {
            ...acc,
            reliability: { ...acc.reliability, successfulSales: acc.reliability.successfulSales + 1, verifiedReviewsCount: count, avgRating: avg },
            reviews: [newReview, ...acc.reviews],
          }
          return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
        }
        return acc
      }
      return {
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId
            ? { ...r, status: 'completed', closedReason: `Buyer confirmed (${rating}★). Payment released.`, buyerRating: rating, buyerReviewComment: comment }
            : r,
        ),
        accounts: prev.accounts.map(updateStats),
      }
    })
    showToast('Payment released to Seller!')
  }, [showToast])

  const sendRoomMessage = useCallback((roomId: string, text: string, attachment?: { name: string; preview?: string }) => {
    if (!text.trim() && !attachment) return
    void api.rooms.sendMessage(roomId, {
      text: text.trim() || `Sent file: ${attachment?.name ?? ''}`,
      attachmentName: attachment?.name,
      attachmentPreview: attachment?.preview,
    })
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.id !== roomId) return r
        const senderRole = prev.user.id === r.sellerId ? 'seller' : 'buyer'
        return {
          ...r,
          typingUser: null,
          messages: [
            ...r.messages,
            {
              id: `msg-${Date.now()}`,
              senderId: prev.user.id,
              senderName: prev.user.name,
              senderRole,
              text: text.trim() || `Sent file: ${attachment?.name ?? ''}`,
              attachmentName: attachment?.name,
              attachmentPreview: attachment?.preview,
              timestamp: nowTime(),
            },
          ],
        }
      }),
    }))
  }, [])

  const signalTyping = useCallback((roomId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, typingUser: prev.user.name, typingAt: Date.now() } : r)),
    }))
  }, [])

  const submitRoomDispute = useCallback((payload: { roomId: string; reason: string; description: string; evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[] }) => {
    const room = state.rooms.find((r) => r.id === payload.roomId)
    if (!room) return { ok: false, error: 'Room not found.' }
    if (room.autoReleased) {
      const msg = 'Closed permanently after 6h auto-release.'
      showToast(msg)
      return { ok: false, error: msg }
    }
    if (room.validUntilMs && Date.now() > room.validUntilMs) {
      const msg = `The ${room.durationDays}-day duration has expired.`
      showToast(msg)
      return { ok: false, error: msg }
    }
    void api.disputes.create(payload)
    const id = `DSP-${Math.floor(910 + Math.random() * 89)}`
    const formatted: EvidenceItem[] = payload.evidence.map((e, i) => ({ ...e, id: `EV-${Date.now()}-${i}`, timestamp: nowLabel() }))
    setState((prev) => ({
      ...prev,
      disputes: [
        {
          id,
          roomId: room.id,
          roomTitle: room.title,
          category: room.category,
          amount: room.price,
          reason: payload.reason,
          description: payload.description,
          buyerId: room.buyerId ?? state.user.id,
          buyerName: room.buyerName ?? state.user.name,
          sellerId: room.sellerId,
          sellerName: room.sellerName,
          buyerEvidence: formatted.filter((e) => e.submittedByRole === 'buyer'),
          sellerEvidence: formatted.filter((e) => e.submittedByRole === 'seller'),
          status: 'open',
          resolution: 'pending',
          createdAt: nowLabel(),
        },
        ...prev.disputes,
      ],
      rooms: prev.rooms.map((r) => (r.id === room.id ? { ...r, status: 'disputed' } : r)),
    }))
    showToast(`Complaint ${id} submitted to Admin.`)
    return { ok: true }
  }, [state.rooms, state.user, showToast])

  const addDisputeEvidence = useCallback((disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => {
    void api.disputes.addEvidence(disputeId, evidence)
    const full: EvidenceItem = { ...evidence, id: `EV-${Date.now()}`, timestamp: nowLabel() }
    setState((prev) => ({
      ...prev,
      disputes: prev.disputes.map((d) =>
        d.id === disputeId
          ? {
              ...d,
              buyerEvidence: full.submittedByRole === 'buyer' ? [...d.buyerEvidence, full] : d.buyerEvidence,
              sellerEvidence: full.submittedByRole === 'seller' ? [...d.sellerEvidence, full] : d.sellerEvidence,
            }
          : d,
      ),
    }))
    showToast('Evidence attached.')
  }, [showToast])

  const resolveDispute = useCallback((id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => {
    void api.disputes.resolve(id, resolution.toUpperCase(), adminNote)
    const target = state.disputes.find((d) => d.id === id)
    if (!target) return
    if (resolution === 'strike_seller') issueStrike(target.sellerId, adminNote)
    if (resolution === 'strike_buyer') issueStrike(target.buyerId, adminNote)
    if (resolution === 'account_frozen') freezeAccountPermanent(target.sellerId)
    setState((prev) => ({
      ...prev,
      disputes: prev.disputes.map((d) => (d.id === id ? { ...d, status: 'resolved', resolution, adminNote } : d)),
      rooms: prev.rooms.map((r) =>
        r.id === target.roomId ? { ...r, status: resolution === 'refund_buyer' ? 'refunded' : resolution === 'account_frozen' ? 'held' : 'completed' } : r,
      ),
    }))
    showToast('Case resolved!')
  }, [state.disputes, issueStrike, freezeAccountPermanent, showToast])

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    clearTokens()
    setState(defaultState())
    setRoute('home')
    showToast('Demo data reset.')
  }, [showToast])

  return (
    <AppContext.Provider
      value={{
        ...state,
        route,
        setLang,
        navigate,
        canAccessRoom,
        openRoom,
        joinRoomByCode,
        toast,
        showToast,
        login,
        registerAccount,
        logout,
        submitIdentityVerification,
        runGovApiCheck,
        approveVerification,
        rejectVerification,
        issueStrike,
        freezeAccountPermanent,
        unfreezeAccount,
        sendRoomInvite,
        markNotificationRead,
        createDealRoom,
        saveBuyerEntrySelfie,
        acceptAndLockProposal,
        fundEscrow,
        submitDeliveryProof,
        revealDelivery,
        autoCloseExpiredRoom,
        fastForwardInspectionExpiry,
        toggleChecklistItem,
        confirmAndRelease,
        sendRoomMessage,
        signalTyping,
        submitRoomDispute,
        addDisputeEvidence,
        resolveDispute,
        resetDemoState,
        pendingVerificationCount: state.verifications.filter((v) => v.status === 'pending').length,
        openDisputeCount: state.disputes.filter((d) => d.status !== 'resolved').length,
        activeUserCount: state.accounts.filter((a) => a.onlineNow).length,
        unreadNotificationsCount: state.notifications.filter((n) => n.toUserId === state.user.id && !n.read).length,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
