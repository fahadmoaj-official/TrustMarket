import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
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
import type {
  DealRoom,
  DisputeRecord,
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
} from './useApp'

const STORAGE_KEY = 'trustmarket_tx_layer_v4'
const CHANNEL_NAME = 'trustmarket_live_sync_v4'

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

function isRoomLockedPrivate(room: DealRoom): boolean {
  return room.status !== 'proposal_draft'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [route, setRoute] = useState<NavRoute>('home')
  const [toast, setToast] = useState<string | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const applyingRemoteRef = useRef(false)

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', state.lang)
  }, [state.lang])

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

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        const parsed = JSON.parse(e.newValue) as AppState
        applyingRemoteRef.current = true
        setState((prev) => ({
          ...prev,
          rooms: parsed.rooms,
          disputes: parsed.disputes,
          verifications: parsed.verifications,
          notifications: parsed.notifications ?? prev.notifications,
          accounts: parsed.accounts,
          auditLogs: parsed.auditLogs,
        }))
      } catch {
        // ignore parse errors
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const showToast = useCallback((msg: string) => setToast(msg), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3800)
    return () => window.clearTimeout(timer)
  }, [toast])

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
        const msg = 'Your account is permanently frozen.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      // STRICT KYC GATE: Unverified users can only browse, NOT join rooms!
      if (state.user.role !== 'admin' && state.user.verificationStatus !== 'verified') {
        const msg = 'Complete Identity Verification (e-KYC) from your Dashboard before joining any Deal Room.'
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
      const match = state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
      if (!match) return { ok: false, error: 'Account not found. Click a quick demo login below.' }
      if ((match.password ?? '') !== password.trim()) return { ok: false, error: 'Wrong password.' }
      if (match.accountState === 'frozen') {
        return { ok: false, error: 'This account has been permanently frozen by Admin after 3 strikes.' }
      }
      const activeUser: UserProfile = { ...match, onlineNow: true, lastActive: 'Online now' }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: activeUser,
        accounts: prev.accounts.map((a) => (a.id === match.id ? activeUser : a)),
      }))
      showToast(`Signed in as ${match.name}!`)
      setRoute('dashboard')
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
      showToast('Account created! Please complete e-KYC in your Dashboard to unlock Deal Rooms.')
      setRoute('dashboard')
      return { ok: true }
    },
    [state.accounts, showToast],
  )

  const logout = useCallback(() => {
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
    showToast('Signed out.')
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
      window.setTimeout(() => {
        setState((prev) => ({
          ...prev,
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, govApiStatus: 'matched', govApiCheckedAt: nowLabel() } : v,
          ),
        }))
      }, 2000)
      showToast('e-KYC submitted! Admin review takes 24–48 hours.')
      return id
    },
    [state.user.id, showToast],
  )

  const runGovApiCheck = useCallback((verificationId: string) => {
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((v) =>
        v.id === verificationId
          ? { ...v, govApiStatus: 'matched', govApiCheckedAt: nowLabel() }
          : v,
      ),
    }))
    showToast('BD Gov API verified: MATCHED ✓')
  }, [showToast])

  const approveVerification = useCallback(
    (id: string) => {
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
    },
    [showToast],
  )

  const rejectVerification = useCallback(
    (id: string, note: string) => {
      setState((prev) => ({
        ...prev,
        verifications: prev.verifications.map((v) =>
          v.id === id ? { ...v, status: 'rejected', adminNote: note } : v,
        ),
      }))
      showToast('Verification rejected.')
    },
    [showToast],
  )

  const issueStrike = useCallback(
    (userId: string, reason: string) => {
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
        const notif: NotificationItem = {
          id: `NOT-${Date.now()}`,
          toUserId: userId,
          fromName: 'TrustMarket Compliance',
          type: 'warning',
          title: `Strike ${nextStrikes}/3 Issued`,
          message:
            nextStrikes >= 3
              ? `${reason}. Account is now flagged for permanent freeze.`
              : `${reason}. Warning color updated on your profile.`,
          read: false,
          createdAt: nowTime(),
        }
        return {
          ...prev,
          accounts: prev.accounts.map(patch),
          user: patch(prev.user),
          notifications: [notif, ...prev.notifications],
          auditLogs: [
            {
              id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
              actor: prev.user.name,
              action: `Issued Strike ${nextStrikes}/3 to ${target.name}: ${reason}`,
              target: target.id,
              category: 'security',
              timestamp: nowLabel(),
            },
            ...prev.auditLogs,
          ],
        }
      })
      showToast('Strike issued & user reliability score lowered.')
    },
    [showToast],
  )

  const freezeAccountPermanent = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.accounts.find((a) => a.id === userId)
        if (!target || target.role === 'admin') return prev
        return {
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.id === userId ? { ...a, accountState: 'frozen', onlineNow: false } : a,
          ),
          // Freeze / hold all active deals involving this account!
          rooms: prev.rooms.map((r) =>
            (r.sellerId === userId || r.buyerId === userId) &&
            r.status !== 'completed' &&
            r.status !== 'refunded'
              ? {
                  ...r,
                  status: 'held',
                  closedReason: `Account (${target.name}) was permanently frozen by Admin after 3 strikes. Activity held.`,
                }
              : r,
          ),
          auditLogs: [
            {
              id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
              actor: prev.user.name,
              action: `PERMANENTLY FROZE account ${target.name} (all active deals placed on hold)`,
              target: target.id,
              category: 'security',
              timestamp: nowLabel(),
            },
            ...prev.auditLogs,
          ],
        }
      })
      showToast('Account permanently frozen & active deals held.')
    },
    [showToast],
  )

  const sendRoomInvite = useCallback(
    (roomId: string, targetUserId: string) => {
      const target = state.accounts.find((a) => a.id === targetUserId)
      const room = state.rooms.find((r) => r.id === roomId)
      if (!target || !room) return { ok: false, error: 'User or room not found.' }
      const notif: NotificationItem = {
        id: `NOT-${Date.now()}`,
        toUserId: target.id,
        fromName: state.user.name,
        type: 'invite',
        title: `Invited to Deal Room ${room.id}`,
        message: `${state.user.name} invited you to "${room.title}" (${formatBDT(room.price)}).`,
        roomId: room.id,
        read: false,
        createdAt: nowTime(),
      }
      setState((prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications],
      }))
      showToast(`Invite sent to @${target.username}!`)
      return { ok: true }
    },
    [state.accounts, state.rooms, state.user.name, showToast],
  )

  const markNotificationRead = useCallback((notifId: string) => {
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
        showToast('Complete Identity Verification (e-KYC) first before creating a Deal Room.')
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
      if (openAfter) setRoute('room')
      showToast(`Room ${id} created!`)
      return room
    },
    [state.isAuthenticated, state.user, showToast],
  )

  // Buyer MUST capture private selfie BEFORE seeing the deal inside the room!
  const saveBuyerEntrySelfie = useCallback((roomId: string, selfieDataUrl: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.id !== roomId) return r
        return {
          ...r,
          buyerId: r.buyerId ?? prev.user.id,
          buyerName: r.buyerName ?? prev.user.name,
          buyerVerified: prev.user.verificationStatus === 'verified',
          buyerSelfie: selfieDataUrl,
          buyerSelfieAt: nowLabel(),
          messages: [
            ...r.messages,
            {
              id: `msg-${Date.now()}`,
              senderId: 'SYSTEM',
              senderName: 'TrustMarket',
              senderRole: 'system',
              text: `${prev.user.name} verified entry selfie and opened the deal details.`,
              timestamp: nowTime(),
            },
          ],
        }
      }),
    }))
    showToast('Entry selfie recorded (Admin only). You can now view the deal!')
  }, [showToast])

  const acceptAndLockProposal = useCallback(
    (roomId: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target || state.user.id === target.sellerId) {
        showToast('Only the Buyer can lock this deal.')
        return
      }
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
    },
    [state.rooms, state.user.id, showToast],
  )

  const fundEscrow = useCallback(
    (roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => {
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
                    text: `Money received by TrustPay! ${formatBDT(r.price)} via ${method} (${paymentRef}). Seller: send item now.`,
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast(`TrustPay received payment via ${method}!`)
    },
    [showToast],
  )

  const submitDeliveryProof = useCallback(
    (roomId: string, note: string, fileName: string, previewUrl?: string) => {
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
                sellerEvidence: [
                  ...r.sellerEvidence,
                  {
                    id: `SEV-${Date.now()}`,
                    submittedByRole: 'seller',
                    submittedByName: r.sellerName,
                    label: 'Seller Delivery Proof',
                    fileName,
                    previewUrl,
                    type: 'screenshot',
                    note,
                    timestamp: nowLabel(),
                  },
                ],
                messages: [
                  ...r.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderId: 'SYSTEM',
                    senderName: 'TrustMarket',
                    senderRole: 'system',
                    text: 'Seller sent item (hidden behind blur). Buyer: click Reveal to start your 6-hour timer.',
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast('Delivery sent! Protected until Buyer clicks Reveal.')
    },
    [showToast],
  )

  const revealDelivery = useCallback((roomId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId && !r.deliveryRevealedAt
          ? {
              ...r,
              deliveryRevealedAt: Date.now(),
              messages: [
                ...r.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId: 'SYSTEM',
                  senderName: 'TrustPay',
                  senderRole: 'system',
                  text: 'Item revealed! 6-hour countdown started. Auto-releases to Seller when time reaches 00:00:00.',
                  timestamp: nowTime(),
                },
              ],
            }
          : r,
      ),
    }))
    showToast('Revealed! 6-hour timer started.')
  }, [showToast])

  // Hard Auto-Close after 6h expires: money goes to Seller & complaint permanently closes!
  const autoCloseExpiredRoom = useCallback((roomId: string) => {
    setState((prev) => {
      const room = prev.rooms.find((r) => r.id === roomId)
      if (!room || room.status !== 'delivered' || !room.deliveryRevealedAt) return prev
      const reason = `6-hour inspection window expired with no complaint. TrustPay automatically released ${formatBDT(room.price)} to Seller (${room.sellerName}) and permanently closed this deal.`
      return {
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId
            ? {
                ...r,
                status: 'completed',
                autoReleased: true,
                closedReason: reason,
                updatedAt: nowLabel(),
                messages: [
                  ...r.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderId: 'SYSTEM',
                    senderName: 'TrustPay Auto-Close',
                    senderRole: 'system',
                    text: reason,
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
        auditLogs: [
          {
            id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
            actor: 'TrustPay Auto-Close',
            action: reason,
            target: roomId,
            category: 'escrow',
            timestamp: nowLabel(),
          },
          ...prev.auditLogs,
        ],
      }
    })
  }, [])

  const fastForwardInspectionExpiry = useCallback(
    (roomId: string) => {
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId
            ? { ...r, deliveryRevealedAt: Date.now() - 6 * 60 * 60 * 1000 - 2000 }
            : r,
        ),
      }))
      window.setTimeout(() => autoCloseExpiredRoom(roomId), 200)
    },
    [autoCloseExpiredRoom],
  )

  const toggleChecklistItem = useCallback((roomId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? { ...r, checklist: r.checklist.map((c) => (c.id === itemId ? { ...c, checked: !c.checked } : c)) }
          : r,
      ),
    }))
  }, [])

  const confirmAndRelease = useCallback(
    (roomId: string, rating: number, comment: string) => {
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
            const avg = Number(
              ((acc.reliability.avgRating * acc.reliability.verifiedReviewsCount + rating) / count).toFixed(1),
            )
            const next: UserProfile = {
              ...acc,
              reliability: { ...acc.reliability, successfulSales: acc.reliability.successfulSales + 1, verifiedReviewsCount: count, avgRating: avg },
              reviews: [newReview, ...acc.reviews],
            }
            return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
          }
          if (acc.id === room.buyerId) {
            const next: UserProfile = {
              ...acc,
              reliability: { ...acc.reliability, successfulPurchases: acc.reliability.successfulPurchases + 1 },
            }
            return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
          }
          return acc
        }
        return {
          ...prev,
          rooms: prev.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: 'completed',
                  closedReason: `Buyer confirmed delivery (${rating}★) inside 6h window. Payment released to Seller.`,
                  buyerRating: rating,
                  buyerReviewComment: comment,
                  updatedAt: nowLabel(),
                }
              : r,
          ),
          accounts: prev.accounts.map(updateStats),
          user: updateStats(prev.user),
        }
      })
      showToast('Payment released to Seller!')
    },
    [showToast],
  )

  const sendRoomMessage = useCallback(
    (roomId: string, text: string, attachment?: { name: string; preview?: string }) => {
      if (!text.trim() && !attachment) return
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
    },
    [],
  )

  const signalTyping = useCallback((roomId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId ? { ...r, typingUser: prev.user.name, typingAt: Date.now() } : r,
      ),
    }))
  }, [])

  // LOGICAL GUARDS: Block complaints if (a) 6h window auto-released OR (b) purchased duration expired!
  const submitRoomDispute = useCallback(
    (payload: {
      roomId: string
      reason: string
      description: string
      evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
    }) => {
      const room = state.rooms.find((r) => r.id === payload.roomId)
      if (!room) return { ok: false, error: 'Room not found.' }
      if (room.autoReleased) {
        const msg = 'Closed permanently: 6-hour inspection window expired and money was already paid to Seller.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      if (room.validUntilMs && Date.now() > room.validUntilMs) {
        const msg = `Cannot report: the ${room.durationDays}-day subscription/ticket duration has already expired.`
        showToast(msg)
        return { ok: false, error: msg }
      }
      const id = `DSP-${Math.floor(910 + Math.random() * 89)}`
      const formatted: EvidenceItem[] = payload.evidence.map((e, i) => ({
        ...e,
        id: `EV-${Date.now()}-${i}`,
        timestamp: nowLabel(),
      }))
      const buyerEv = formatted.filter((e) => e.submittedByRole === 'buyer')
      const sellerEv = formatted.filter((e) => e.submittedByRole === 'seller')
      const record: DisputeRecord = {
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
        autoReleasedDeal: false,
        buyerEvidence: [...room.buyerEvidence, ...buyerEv],
        sellerEvidence: [...room.sellerEvidence, ...sellerEv],
        status: 'open',
        resolution: 'pending',
        createdAt: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        disputes: [record, ...prev.disputes],
        rooms: prev.rooms.map((r) =>
          r.id === room.id
            ? {
                ...r,
                status: 'disputed',
                buyerEvidence: [...r.buyerEvidence, ...buyerEv],
                sellerEvidence: [...r.sellerEvidence, ...sellerEv],
              }
            : r,
        ),
      }))
      showToast(`Complaint ${id} submitted to Admin.`)
      return { ok: true }
    },
    [state.rooms, state.user, showToast],
  )

  const addDisputeEvidence = useCallback(
    (disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => {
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
    },
    [showToast],
  )

  const resolveDispute = useCallback(
    (id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => {
      const target = state.disputes.find((d) => d.id === id)
      if (!target) return
      if (resolution === 'strike_seller') issueStrike(target.sellerId, adminNote)
      if (resolution === 'strike_buyer') issueStrike(target.buyerId, adminNote)
      if (resolution === 'account_frozen') freezeAccountPermanent(target.sellerId)
      setState((prev) => ({
        ...prev,
        disputes: prev.disputes.map((d) =>
          d.id === id ? { ...d, status: 'resolved', resolution, adminNote } : d,
        ),
        rooms: prev.rooms.map((r) =>
          r.id === target.roomId
            ? {
                ...r,
                status: resolution === 'refund_buyer' ? 'refunded' : resolution === 'account_frozen' ? 'held' : 'completed',
              }
            : r,
        ),
      }))
      showToast('Case resolved!')
    },
    [state.disputes, issueStrike, freezeAccountPermanent, showToast],
  )

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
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
        unreadNotificationsCount: state.notifications.filter(
          (n) => n.toUserId === state.user.id && !n.read,
        ).length,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
