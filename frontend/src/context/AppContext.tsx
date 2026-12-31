import { useCallback, useEffect, useState, type ReactNode } from 'react'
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
  AuditLog,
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

const STORAGE_KEY = 'trustmarket_tx_layer_v1'

function defaultState(): AppState {
  return {
    isAuthenticated: false,
    user: INITIAL_USER,
    accounts: DEMO_ACCOUNTS,
    rooms: SEED_ROOMS,
    activeRoomId: 'TM-TKT-204',
    disputes: SEED_DISPUTES,
    verifications: SEED_VERIFICATIONS,
    auditLogs: SEED_AUDIT_LOGS,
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

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [route, setRoute] = useState<NavRoute>('home')
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors
    }
  }, [state])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const navigate = useCallback((next: NavRoute) => {
    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const openRoom = useCallback((roomId: string) => {
    setState((prev) => ({ ...prev, activeRoomId: roomId }))
    setRoute('room')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const joinRoomByCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase()
      const room = state.rooms.find((r) => r.id.toUpperCase() === normalized)
      if (!room) {
        return {
          ok: false,
          error: `Room "${normalized}" not found. Try TM-TKT-204 or TM-SUB-881.`,
        }
      }
      setState((prev) => ({
        ...prev,
        activeRoomId: room.id,
        rooms: prev.rooms.map((r) => {
          if (r.id !== room.id) return r
          if (r.buyerId || !prev.isAuthenticated || prev.user.id === r.sellerId) return r
          return {
            ...r,
            buyerId: prev.user.id,
            buyerName: prev.user.name,
            buyerVerified: prev.user.verificationStatus === 'verified',
            updatedAt: nowLabel(),
          }
        }),
      }))
      setRoute('room')
      showToast(`Joined Deal Room ${room.id}`)
      return { ok: true }
    },
    [state.rooms, showToast],
  )

  const login = useCallback(
    (email: string, password: string) => {
      const match = state.accounts.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase(),
      )
      if (!match) return { ok: false, error: 'Account not found. Click a quick demo login below.' }
      if ((match.password ?? '') !== password.trim()) {
        return { ok: false, error: 'Incorrect password.' }
      }
      if (match.accountState === 'suspended') {
        return { ok: false, error: 'This account is suspended by platform admin.' }
      }
      const activeUser: UserProfile = { ...match, onlineNow: true, lastActive: 'Online now' }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: match.name,
        action: `Signed in (${match.role.toUpperCase()})`,
        target: match.id,
        category: 'auth',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: activeUser,
        accounts: prev.accounts.map((a) => (a.id === match.id ? activeUser : a)),
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Welcome, ${match.name}!`)
      setRoute('dashboard')
      return { ok: true }
    },
    [state.accounts, showToast],
  )

  const registerAccount = useCallback(
    (payload: { name: string; email: string; phone: string; city: string; password: string }) => {
      const email = payload.email.trim().toLowerCase()
      if (state.accounts.some((a) => a.email.toLowerCase() === email)) {
        return { ok: false, error: 'Email already registered.' }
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
      showToast('Unified account created — buy & sell safely once verified!')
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
    showToast('Signed out safely.')
  }, [state.user.id, showToast])

  const submitIdentityVerification = useCallback(
    (payload: SubmitIdentityPayload) => {
      const id = `VER-${Math.floor(300 + Math.random() * 699)}`
      const masked =
        payload.nidNumber.length >= 4
          ? `•••• •••• •••• ${payload.nidNumber.slice(-4)}`
          : '•••• ••••'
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
        livenessChecks: payload.livenessChecks,
        matchScore: Number((96.8 + Math.random() * 2.8).toFixed(1)),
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
      showToast('Identity verification submitted (24–48h review).')
      return id
    },
    [state.user.id, showToast],
  )

  const approveVerification = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.verifications.find((v) => v.id === id)
        if (!target) return prev
        const patch = (u: UserProfile): UserProfile => {
          if (u.id !== target.userId) return u
          const next = { ...u, verificationStatus: 'verified' as const, verifiedAt: nowLabel() }
          return {
            ...next,
            reliability: { ...next.reliability, score: computeReliabilityScore(next) },
          }
        }
        return {
          ...prev,
          user: patch(prev.user),
          accounts: prev.accounts.map(patch),
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, status: 'approved', slaHours: 'Approved just now' } : v,
          ),
        }
      })
      showToast('User verified! TrustMark badge activated.')
    },
    [showToast],
  )

  const rejectVerification = useCallback(
    (id: string, note: string) => {
      setState((prev) => {
        const target = prev.verifications.find((v) => v.id === id)
        if (!target) return prev
        return {
          ...prev,
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, status: 'rejected', adminNote: note } : v,
          ),
        }
      })
      showToast('Verification rejected.')
    },
    [showToast],
  )

  const toggleSuspendAccount = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === userId && a.role !== 'admin'
            ? {
                ...a,
                accountState: a.accountState === 'suspended' ? 'active' : 'suspended',
                onlineNow: false,
              }
            : a,
        ),
      }))
      showToast('Account status updated.')
    },
    [showToast],
  )

  const createDealRoom = useCallback(
    (payload: CreateRoomPayload) => {
      if (!state.isAuthenticated) {
        showToast('Please sign in to create a Deal Room.')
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
        providerName: 'Authorized Payment Gateway (Escrow Partner)',
        status: 'proposal_draft',
        sellerId: state.user.id,
        sellerName: state.user.name,
        sellerVerified: state.user.verificationStatus === 'verified',
        buyerId: null,
        buyerName: null,
        buyerVerified: false,
        proposalFields: payload.proposalFields,
        checklist: payload.checklistLabels.map((label, i) => ({
          id: `chk-${i}`,
          label,
          checked: false,
        })),
        messages: [
          {
            id: `msg-${Date.now()}`,
            senderId: 'SYSTEM',
            senderName: 'TrustMarket',
            senderRole: 'system',
            text: `Deal Room ${id} created. Share this ID with your buyer to review & lock the proposal.`,
            timestamp: nowTime(),
          },
        ],
        buyerEvidence: [],
        sellerEvidence: [],
        createdAt: nowLabel(),
        updatedAt: nowLabel(),
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: state.user.name,
        action: `Created Deal Room ${id} (${payload.category})`,
        target: id,
        category: 'room',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        rooms: [room, ...prev.rooms],
        activeRoomId: id,
        auditLogs: [log, ...prev.auditLogs],
      }))
      setRoute('room')
      showToast(`Room ${id} ready! Share the ID with the buyer.`)
      return room
    },
    [state.isAuthenticated, state.user, showToast],
  )

  const acceptAndLockProposal = useCallback(
    (roomId: string) => {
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
                updatedAt: nowLabel(),
                messages: [
                  ...r.messages,
                  {
                    id: `msg-${Date.now()}`,
                    senderId: 'SYSTEM',
                    senderName: 'TrustMarket',
                    senderRole: 'system',
                    text: 'Proposal accepted & permanently locked. Ready for protected payment.',
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast('Proposal locked! Proceed to protected escrow payment.')
    },
    [showToast],
  )

  const fundEscrow = useCallback(
    (roomId: string) => {
      setState((prev) => {
        const room = prev.rooms.find((r) => r.id === roomId)
        if (!room) return prev
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.name,
          action: `Protected ${formatBDT(room.price)} via Authorized Payment Provider`,
          target: roomId,
          category: 'escrow',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          rooms: prev.rooms.map((r) =>
            r.id === roomId
              ? {
                  ...r,
                  status: 'escrow_funded',
                  updatedAt: nowLabel(),
                  messages: [
                    ...r.messages,
                    {
                      id: `msg-${Date.now()}`,
                      senderId: 'SYSTEM',
                      senderName: 'TrustMarket',
                      senderRole: 'system',
                      text: `Payment Done! ${formatBDT(r.price)} secured via Authorized Payment Provider. Seller can now deliver.`,
                      timestamp: nowTime(),
                    },
                  ],
                }
              : r,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Escrow funded safely via authorized payment provider!')
    },
    [showToast],
  )

  const submitDeliveryProof = useCallback(
    (roomId: string, note: string, fileName: string) => {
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
            type: 'screenshot',
            note,
            timestamp: nowLabel(),
          }
          return {
            ...r,
            status: 'delivered',
            deliveryNote: note,
            deliveryProofFile: fileName || 'delivery-proof.png',
            sellerEvidence: [...r.sellerEvidence, proof],
            updatedAt: nowLabel(),
            messages: [
              ...r.messages,
              {
                id: `msg-${Date.now()}`,
                senderId: 'SYSTEM',
                senderName: 'TrustMarket',
                senderRole: 'system',
                text: 'Seller submitted delivery & proof. Buyer: please verify each checklist item.',
                timestamp: nowTime(),
              },
            ],
          }
        }),
      }))
      showToast('Delivery proof shared! Waiting for buyer checklist confirmation.')
    },
    [showToast],
  )

  const toggleChecklistItem = useCallback((roomId: string, itemId: string) => {
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) =>
        r.id === roomId
          ? {
              ...r,
              checklist: r.checklist.map((c) =>
                c.id === itemId ? { ...c, checked: !c.checked } : c,
              ),
            }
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
          comment: comment || 'Verified delivery matched the locked proposal.',
          category: room.category,
          date: 'Today',
        }
        const updateAccountStats = (acc: UserProfile): UserProfile => {
          if (acc.id === room.sellerId) {
            const totalReviews = acc.reliability.verifiedReviewsCount + 1
            const newAvg = Number(
              (
                (acc.reliability.avgRating * acc.reliability.verifiedReviewsCount + rating) /
                totalReviews
              ).toFixed(1),
            )
            const next: UserProfile = {
              ...acc,
              reliability: {
                ...acc.reliability,
                successfulSales: acc.reliability.successfulSales + 1,
                verifiedReviewsCount: totalReviews,
                avgRating: newAvg,
              },
              reviews: [newReview, ...acc.reviews],
            }
            return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
          }
          if (acc.id === room.buyerId) {
            const next: UserProfile = {
              ...acc,
              reliability: {
                ...acc.reliability,
                successfulPurchases: acc.reliability.successfulPurchases + 1,
              },
            }
            return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
          }
          return acc
        }
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.name,
          action: `Verified deal & released ${formatBDT(room.price)} to ${room.sellerName} (${rating}★)`,
          target: roomId,
          category: 'escrow',
          timestamp: nowLabel(),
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
                      senderName: 'TrustMarket',
                      senderRole: 'system',
                      text: `Buyer confirmed all items (${rating}★). ${formatBDT(r.price)} released to Seller! Reliability scores updated.`,
                      timestamp: nowTime(),
                    },
                  ],
                }
              : r,
          ),
          accounts: prev.accounts.map(updateAccountStats),
          user: updateAccountStats(prev.user),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Deal completed! Payment released & Reliability Score updated.')
    },
    [showToast],
  )

  const sendRoomMessage = useCallback((roomId: string, text: string) => {
    const clean = text.trim()
    if (!clean) return
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => {
        if (r.id !== roomId) return r
        const senderRole = prev.user.id === r.sellerId ? 'seller' : 'buyer'
        return {
          ...r,
          messages: [
            ...r.messages,
            {
              id: `msg-${Date.now()}`,
              senderId: prev.user.id,
              senderName: prev.isAuthenticated ? prev.user.name : 'Guest',
              senderRole,
              text: clean,
              timestamp: nowTime(),
            },
          ],
        }
      }),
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
      const formattedEvidence: EvidenceItem[] = payload.evidence.map((e, i) => ({
        ...e,
        id: `EV-${Date.now()}-${i}`,
        timestamp: nowLabel(),
      }))
      const buyerEv = formattedEvidence.filter((e) => e.submittedByRole === 'buyer')
      const sellerEv = formattedEvidence.filter((e) => e.submittedByRole === 'seller')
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
                    senderName: 'TrustMarket',
                    senderRole: 'system',
                    text: `Evidence-based dispute ${id} opened. Escrow funds are frozen pending admin review.`,
                    timestamp: nowTime(),
                  },
                ],
              }
            : r,
        ),
      }))
      showToast(`Dispute ${id} filed! Both parties can submit evidence.`)
    },
    [state.rooms, state.user.name, showToast],
  )

  const addDisputeEvidence = useCallback(
    (disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => {
      const full: EvidenceItem = {
        ...evidence,
        id: `EV-${Date.now()}`,
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        disputes: prev.disputes.map((d) =>
          d.id === disputeId
            ? {
                ...d,
                buyerEvidence:
                  full.submittedByRole === 'buyer'
                    ? [...d.buyerEvidence, full]
                    : d.buyerEvidence,
                sellerEvidence:
                  full.submittedByRole === 'seller'
                    ? [...d.sellerEvidence, full]
                    : d.sellerEvidence,
              }
            : d,
        ),
      }))
      showToast('Supporting evidence added to dispute record.')
    },
    [showToast],
  )

  const resolveDispute = useCallback(
    (
      id: string,
      resolution: Exclude<DisputeResolution, 'pending'>,
      adminNote: string,
    ) => {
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
              ? {
                  ...r,
                  status: resolution === 'release_seller' ? 'completed' : 'refunded',
                }
              : r,
          ),
          accounts: prev.accounts.map((a) => {
            if (a.name !== target.sellerName) return a
            const next: UserProfile = {
              ...a,
              reliability: {
                ...a.reliability,
                disputeCount: a.reliability.disputeCount + 1,
                refundCount:
                  resolution === 'refund_buyer' || resolution === 'account_suspended'
                    ? a.reliability.refundCount + 1
                    : a.reliability.refundCount,
              },
            }
            return { ...next, reliability: { ...next.reliability, score: computeReliabilityScore(next) } }
          }),
        }
      })
      showToast('Dispute resolved & reliability metrics updated.')
    },
    [showToast],
  )

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setState(defaultState())
    setRoute('home')
    showToast('Demo state reset.')
  }, [showToast])

  return (
    <AppContext.Provider
      value={{
        ...state,
        route,
        navigate,
        openRoom,
        joinRoomByCode,
        toast,
        showToast,
        login,
        registerAccount,
        logout,
        submitIdentityVerification,
        approveVerification,
        rejectVerification,
        toggleSuspendAccount,
        createDealRoom,
        acceptAndLockProposal,
        fundEscrow,
        submitDeliveryProof,
        toggleChecklistItem,
        confirmAndRelease,
        sendRoomMessage,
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
