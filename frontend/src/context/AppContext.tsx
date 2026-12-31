import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Lang } from '../data/i18n'
import {
  DEMO_ACCOUNTS,
  INITIAL_USER,
  SEED_AUDIT_LOGS,
  SEED_DISPUTES,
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

const STORAGE_KEY = 'trustmarket_tx_layer_v3'
const CHANNEL_NAME = 'trustmarket_live_sync_v3'

function defaultState(): AppState {
  return {
    isAuthenticated: false,
    user: INITIAL_USER,
    accounts: DEMO_ACCOUNTS,
    rooms: SEED_ROOMS,
    activeRoomId: 'TM-TKT-309',
    disputes: SEED_DISPUTES,
    verifications: SEED_VERIFICATIONS,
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
  const raw = 76 + ratingBonus + ageBonus - disputeRate * 45 - refundRate * 35
  return Math.max(40, Math.min(100, Math.round(raw)))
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

  // Apply Bangla font attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-lang', state.lang)
  }, [state.lang])

  // Real-time cross-tab sync so Seller & Buyer see changes instantly!
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME)
      channelRef.current = ch
      ch.onmessage = (event) => {
        const incoming = event.data as Partial<AppState> | undefined
        if (!incoming?.rooms) return
        applyingRemoteRef.current = true
        setState((prev) => ({
          ...prev,
          rooms: incoming.rooms ?? prev.rooms,
          disputes: incoming.disputes ?? prev.disputes,
          verifications: incoming.verifications ?? prev.verifications,
          accounts: incoming.accounts ?? prev.accounts,
          auditLogs: incoming.auditLogs ?? prev.auditLogs,
        }))
      }
      return () => {
        ch.close()
        channelRef.current = null
      }
    }
    return undefined
  }, [])

  // Persist & broadcast shared marketplace records (keeps each tab's own login intact!)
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
      accounts: state.accounts,
      auditLogs: state.auditLogs,
    })
  }, [state])

  // Cross-tab fallback listener for storage event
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

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const setLang = useCallback((lang: Lang) => {
    setState((prev) => ({ ...prev, lang }))
  }, [])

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
      if (!canAccessRoom(room)) {
        const msg = 'This room is private & locked. Only the Buyer and Seller can enter.'
        showToast(msg)
        return { ok: false, error: msg }
      }
      setState((prev) => ({
        ...prev,
        activeRoomId: roomId,
        rooms: prev.rooms.map((r) => {
          if (r.id !== roomId) return r
          if (
            r.status === 'proposal_draft' &&
            !r.buyerId &&
            prev.isAuthenticated &&
            prev.user.id !== r.sellerId &&
            prev.user.role !== 'admin'
          ) {
            return {
              ...r,
              buyerId: prev.user.id,
              buyerName: prev.user.name,
              buyerVerified: prev.user.verificationStatus === 'verified',
              updatedAt: nowLabel(),
              messages: [
                ...r.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId: 'SYSTEM',
                  senderName: 'TrustMarket',
                  senderRole: 'system',
                  text: `${prev.user.name} joined as the Buyer.`,
                  timestamp: nowTime(),
                },
              ],
            }
          }
          return r
        }),
      }))
      setRoute('room')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return { ok: true }
    },
    [state.rooms, canAccessRoom, showToast],
  )

  const joinRoomByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase()
      const room = state.rooms.find((r) => r.id.toUpperCase() === normalized)
      if (!room) {
        return { ok: false, error: `Room "${normalized}" not found. Try TM-TKT-309.` }
      }
      return openRoom(room.id)
    },
    [state.rooms, openRoom],
  )

  const login = useCallback(
    (email: string, password: string) => {
      const match = state.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase())
      if (!match) return { ok: false, error: 'Account not found. Click a quick demo login below.' }
      if ((match.password ?? '') !== password.trim()) return { ok: false, error: 'Wrong password.' }
      if (match.accountState === 'suspended') return { ok: false, error: 'This account is suspended.' }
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
        return { ok: false, error: 'This email is already registered.' }
      }
      const id = `USR-${Math.floor(1000 + Math.random() * 8999)}`
      const created: UserProfile = {
        id,
        name: payload.name.trim(),
        email,
        phone: payload.phone.trim(),
        city: payload.city,
        role: 'user',
        password: payload.password,
        onlineNow: true,
        accountState: 'active',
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
      showToast('Account created!')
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

  // Note: Behind-the-scenes Gov API verification runs silently (visible ONLY in Admin Dashboard!)
  const submitIdentityVerification = useCallback(
    (payload: SubmitIdentityPayload) => {
      const id = `VER-${Math.floor(300 + Math.random() * 699)}`
      const masked =
        payload.nidNumber.length >= 4 ? `•••• •••• •••• ${payload.nidNumber.slice(-4)}` : '•••• ••••'
      const submission: VerificationSubmission = {
        id,
        userId: state.user.id,
        userName: payload.name,
        email: payload.email,
        phone: payload.phone,
        city: payload.city,
        nidNumber: payload.nidNumber,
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

      // Auto-complete simulated BD Gov NID API check silently for Admin view
      window.setTimeout(() => {
        setState((prev) => ({
          ...prev,
          verifications: prev.verifications.map((v) =>
            v.id === id
              ? { ...v, govApiStatus: 'matched', govApiCheckedAt: nowLabel() }
              : v,
          ),
        }))
      }, 2200)

      showToast('Submitted! Your profile is under review (24–48 hours).')
      return id
    },
    [state.user.id, showToast],
  )

  const runGovApiCheck = useCallback((verificationId: string) => {
    setState((prev) => ({
      ...prev,
      verifications: prev.verifications.map((v) =>
        v.id === verificationId
          ? {
              ...v,
              govApiStatus: 'matched',
              govApiRef: v.govApiRef ?? `BD-NID-${Math.floor(100000 + Math.random() * 899999)}`,
              govApiCheckedAt: nowLabel(),
            }
          : v,
      ),
    }))
    showToast('BD Gov NID check returned: MATCHED ✓')
  }, [showToast])

  const approveVerification = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.verifications.find((v) => v.id === id)
        if (!target) return prev
        const patch = (u: UserProfile): UserProfile => {
          if (u.id !== target.userId) return u
          const next = { ...u, verificationStatus: 'verified' as const, verifiedAt: nowLabel() }
          return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
        }
        return {
          ...prev,
          user: patch(prev.user),
          accounts: prev.accounts.map(patch),
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, status: 'approved', slaHours: 'Approved' } : v,
          ),
        }
      })
      showToast('Verified badge approved!')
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
      showToast('Request rejected.')
    },
    [showToast],
  )

  const toggleSuspendAccount = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === userId && a.role !== 'admin'
            ? { ...a, accountState: a.accountState === 'suspended' ? 'active' : 'suspended', onlineNow: false }
            : a,
        ),
      }))
      showToast('Account status updated.')
    },
    [showToast],
  )

  const createDealRoom = useCallback(
    (payload: CreateRoomPayload, openAfter = true) => {
      if (!state.isAuthenticated) {
        showToast('Please log in first to create a room.')
        setRoute('login')
        return null
      }
      const id = generateRoomCode(payload.category)
      const room: DealRoom = {
        id,
        category: payload.category,
        title: payload.title,
        price: payload.price,
        deliveryWindow: payload.deliveryWindow,
        providerName: 'TrustPay Escrow',
        status: 'proposal_draft',
        sellerId: state.user.id,
        sellerName: state.user.name,
        sellerVerified: state.user.verificationStatus === 'verified',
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
            text: `Room ${id} created by Seller (${state.user.name}). Share this ID with your Buyer.`,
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
        auditLogs: [
          {
            id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
            actor: state.user.name,
            action: `Created deal room ${id} (private seller selfie captured)`,
            target: id,
            category: 'room',
            timestamp: nowLabel(),
          },
          ...prev.auditLogs,
        ],
      }))
      if (openAfter) setRoute('room')
      showToast(`Room ${id} created! Share it with the buyer.`)
      return room
    },
    [state.isAuthenticated, state.user, showToast],
  )

  const acceptAndLockProposal = useCallback(
    (roomId: string, buyerSelfie?: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target) return
      if (!state.isAuthenticated || state.user.id === target.sellerId) {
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
                buyerId: r.buyerId ?? prev.user.id,
                buyerName: r.buyerName ?? prev.user.name,
                buyerVerified: prev.user.verificationStatus === 'verified',
                buyerSelfie: buyerSelfie ?? r.buyerSelfie,
                buyerSelfieAt: buyerSelfie ? nowLabel() : r.buyerSelfieAt,
                updatedAt: nowLabel(),
                messages: [
                  ...r.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderId: 'SYSTEM',
                    senderName: 'TrustMarket',
                    senderRole: 'system',
                    text: 'Deal locked! Private selfie recorded for security (Admin only). Nobody else can enter this room.',
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast('Deal locked! Room is now private.')
    },
    [state.rooms, state.isAuthenticated, state.user.id, showToast],
  )

  const fundEscrow = useCallback(
    (roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target || state.user.id !== target.buyerId) {
        showToast('Only the Buyer can make this payment.')
        return
      }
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
                    text: `Money received by TrustPay! ${formatBDT(r.price)} via ${method} (${paymentRef}). Seller: send the item now.`,
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast(`TrustPay received ${formatBDT(target.price)} via ${method}!`)
    },
    [state.rooms, state.user.id, showToast],
  )

  const submitDeliveryProof = useCallback(
    (roomId: string, note: string, fileName: string, previewUrl?: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target || state.user.id !== target.sellerId) {
        showToast('Only the Seller can send delivery proof.')
        return
      }
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) => {
          if (r.id !== roomId) return r
          const proof: EvidenceItem = {
            id: `SEV-${Date.now()}`,
            submittedByRole: 'seller',
            submittedByName: r.sellerName,
            label: 'Seller Delivery Proof',
            fileName: fileName || 'delivery-proof.png',
            previewUrl,
            type: 'screenshot',
            note,
            timestamp: nowLabel(),
          }
          return {
            ...r,
            status: 'delivered',
            deliveryNote: note,
            deliveryProofFile: fileName || 'delivery-proof.png',
            deliveryProofPreview: previewUrl,
            deliveryRevealedAt: undefined,
            inspectionWindowHours: r.inspectionWindowHours ?? 6,
            sellerEvidence: [...r.sellerEvidence, proof],
            updatedAt: nowLabel(),
            messages: [
              ...r.messages,
              {
                id: `msg-${Date.now()}`,
                senderId: 'SYSTEM',
                senderName: 'TrustMarket',
                senderRole: 'system',
                text: 'Item sent (blurred for security). Buyer: click Reveal to start your 6-hour check timer.',
                timestamp: nowTime(),
              },
            ],
          }
        }),
      }))
      showToast('Item sent! Blurred until Buyer clicks Reveal.')
    },
    [state.rooms, state.user.id, showToast],
  )

  const revealDelivery = useCallback((roomId: string) => {
    const target = state.rooms.find((r) => r.id === roomId)
    if (!target || state.user.id !== target.buyerId) {
      showToast('Only the Buyer can reveal the item.')
      return
    }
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
                  text: 'Buyer revealed the item. The 6-hour inspection timer has started.',
                  timestamp: nowTime(),
                },
              ],
            }
          : r,
      ),
    }))
    showToast('Revealed! Your 6-hour check timer has started.')
  }, [state.rooms, state.user.id, showToast])

  const fastForwardInspectionExpiry = useCallback((roomId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? { ...r, deliveryRevealedAt: Date.now() - 6 * 60 * 60 * 1000 - 5000 }
          : r,
      ),
    }))
    showToast('Demo: Fast-forwarded past 6 hours.')
  }, [showToast])

  const toggleChecklistItem = useCallback(
    (roomId: string, itemId: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target || state.user.id !== target.buyerId) return
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId
            ? { ...r, checklist: r.checklist.map((c) => (c.id === itemId ? { ...c, checked: !c.checked } : c)) }
            : r,
        ),
      }))
    },
    [state.rooms, state.user.id],
  )

  const confirmAndRelease = useCallback(
    (roomId: string, rating: number, comment: string) => {
      const target = state.rooms.find((r) => r.id === roomId)
      if (!target || state.user.id !== target.buyerId) return
      setState((prev) => {
        const room = prev.rooms.find((r) => r.id === roomId)
        if (!room) return prev
        const newReview: ReviewItem = {
          id: `REV-${Date.now()}`,
          fromName: room.buyerName ?? prev.user.name,
          fromVerified: true,
          rating,
          comment: comment || 'Everything matched the deal.',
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
                  buyerRating: rating,
                  buyerReviewComment: comment,
                  updatedAt: nowLabel(),
                  messages: [
                    ...r.messages,
                    {
                      id: `msg-${Date.now()}`,
                      senderId: 'SYSTEM',
                      senderName: 'TrustPay',
                      senderRole: 'system',
                      text: `Buyer confirmed (${rating}★)! TrustPay sent ${formatBDT(r.price)} to Seller. Deal stays saved permanently.`,
                      timestamp: nowTime(),
                    },
                  ],
                }
              : r,
          ),
          accounts: prev.accounts.map(updateStats),
          user: updateStats(prev.user),
        }
      })
      showToast('Done! Seller paid & deal saved permanently.')
    },
    [state.rooms, state.user.id, showToast],
  )

  const updateLateReview = useCallback((roomId: string, rating: number, comment: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId ? { ...r, buyerRating: rating, buyerReviewComment: comment, updatedAt: nowLabel() } : r,
      ),
    }))
    showToast('Review updated!')
  }, [showToast])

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
                senderName: prev.isAuthenticated ? prev.user.name : 'Guest',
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
        r.id === roomId
          ? { ...r, typingUser: prev.user.name, typingAt: Date.now() }
          : r,
      ),
    }))
  }, [])

  const submitRoomDispute = useCallback(
    (payload: {
      roomId: string
      reason: string
      description: string
      evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
    }) => {
      const room = state.rooms.find((r) => r.id === payload.roomId)
      if (!room) return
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
        buyerName: room.buyerName ?? state.user.name,
        sellerName: room.sellerName,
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
                messages: [
                  ...r.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderId: 'SYSTEM',
                    senderName: 'TrustPay',
                    senderRole: 'system',
                    text: `Problem reported (${id}). Admin will review both sides' proof.`,
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast(`Problem reported (${id}). Admin notified.`)
    },
    [state.rooms, state.user.name, showToast],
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
      showToast('Proof file added.')
    },
    [showToast],
  )

  const resolveDispute = useCallback(
    (id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => {
      setState((prev) => {
        const target = prev.disputes.find((d) => d.id === id)
        if (!target) return prev
        return {
          ...prev,
          disputes: prev.disputes.map((d) =>
            d.id === id ? { ...d, status: 'resolved', resolution, adminNote } : d,
          ),
          rooms: prev.rooms.map((r) =>
            r.id === target.roomId
              ? { ...r, status: resolution === 'release_seller' ? 'completed' : 'refunded' }
              : r,
          ),
        }
      })
      showToast('Case resolved!')
    },
    [showToast],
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
        toggleSuspendAccount,
        createDealRoom,
        acceptAndLockProposal,
        fundEscrow,
        submitDeliveryProof,
        revealDelivery,
        fastForwardInspectionExpiry,
        toggleChecklistItem,
        confirmAndRelease,
        updateLateReview,
        sendRoomMessage,
        signalTyping,
        submitRoomDispute,
        addDisputeEvidence,
        resolveDispute,
        resetDemoState,
        pendingVerificationCount: state.verifications.filter((v) => v.status === 'pending').length,
        openDisputeCount: state.disputes.filter((d) => d.status !== 'resolved').length,
        activeUserCount: state.accounts.filter((a) => a.onlineNow).length,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
