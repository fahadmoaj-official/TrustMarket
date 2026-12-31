import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { toast as sonnerToast } from 'sonner'
import type { Lang } from '../data/i18n'
import { INITIAL_USER } from '../data/seed'
import { api, clearTokens, purgeLegacyLocalStorage, setTokens, subscribeApiBusy } from '../lib/api'
import type {
  AuditLog,
  ChatMessage,
  DealCategory,
  DealRoom,
  DealStatus,
  DisputeRecord,
  DisputeResolution,
  DisputeStatus,
  EvidenceItem,
  NavRoute,
  NotificationItem,
  ProposalField,
  ReviewItem,
  UserProfile,
  VerificationSubmission,
} from '../types'
import {
  AppContext,
  type ActionResult,
  type AppState,
  type CreateRoomPayload,
  type SubmitIdentityPayload,
  type ToastType,
} from './useApp'

function emptyState(): AppState {
  return {
    isAuthenticated: false,
    user: INITIAL_USER,
    accounts: [],
    rooms: [],
    activeRoomId: null,
    disputes: [],
    verifications: [],
    notifications: [],
    auditLogs: [],
    lang: 'en',
  }
}

function fmtDate(val: unknown): string {
  if (!val) return ''
  return new Date(String(val)).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function fmtTime(val: unknown): string {
  if (!val) return ''
  return new Date(String(val)).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function mapBackendUser(raw: Record<string, unknown>, fallback?: UserProfile): UserProfile {
  const createdAt = raw.createdAt ? new Date(String(raw.createdAt)) : new Date()
  const months = Math.max(
    0,
    Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24 * 30)),
  )
  const roleStr = String(raw.role || fallback?.role || 'USER').toLowerCase()
  const vStatus = String(
    raw.verificationStatus || fallback?.verificationStatus || 'UNVERIFIED',
  ).toLowerCase() as UserProfile['verificationStatus']
  const aState =
    String(raw.accountState || fallback?.accountState || 'ACTIVE').toLowerCase() === 'frozen'
      ? 'frozen'
      : 'active'

  const reviews: ReviewItem[] = Array.isArray(raw.reviewsReceived)
    ? (raw.reviewsReceived as Record<string, unknown>[]).map((rv) => {
        const from = rv.fromUser as Record<string, unknown> | undefined
        return {
          id: String(rv.id || ''),
          fromName: String(from?.name || 'Verified User'),
          fromVerified: String(from?.verificationStatus || '').toUpperCase() === 'VERIFIED',
          rating: Number(rv.rating || 5),
          comment: String(rv.comment || ''),
          category:
            String(rv.category || 'TICKETS').toUpperCase() === 'SUBSCRIPTIONS'
              ? 'subscriptions'
              : 'tickets',
          date: fmtDate(rv.createdAt),
        }
      })
    : fallback?.reviews ?? []

  return {
    id: String(raw.id || fallback?.id || ''),
    username: String(raw.username || fallback?.username || 'user'),
    name: String(raw.name || fallback?.name || 'User'),
    email: String(raw.email || fallback?.email || ''),
    phone: String(raw.phone || fallback?.phone || ''),
    city: String(raw.city || fallback?.city || 'Dhaka'),
    role: roleStr === 'admin' ? 'admin' : 'user',
    onlineNow: Boolean(raw.onlineNow ?? false),
    accountState: aState,
    strikes: Number(raw.strikes ?? fallback?.strikes ?? 0),
    strikeReasons: Array.isArray(raw.strikeLogs)
      ? (raw.strikeLogs as Record<string, unknown>[]).map(
          (s) => `Strike ${String(s.strikeNum)}: ${String(s.reason)}`,
        )
      : fallback?.strikeReasons ?? [],
    nidFull: String(raw.nidFull || fallback?.nidFull || 'Not submitted'),
    nidMasked: String(raw.nidMasked || fallback?.nidMasked || 'Not submitted'),
    verificationStatus: vStatus,
    verifiedAt: raw.verifiedAt ? fmtDate(raw.verifiedAt) : fallback?.verifiedAt,
    joinedAt: createdAt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
    lastActive: raw.onlineNow ? 'Online now' : fmtDate(raw.lastActiveAt || raw.createdAt),
    reliability: {
      score: Number(raw.reliabilityScore ?? fallback?.reliability.score ?? 0),
      successfulSales: Number(raw.successfulSales ?? fallback?.reliability.successfulSales ?? 0),
      successfulPurchases: Number(
        raw.successfulPurchases ?? fallback?.reliability.successfulPurchases ?? 0,
      ),
      disputeCount: Number(raw.disputeCount ?? fallback?.reliability.disputeCount ?? 0),
      refundCount: Number(raw.refundCount ?? fallback?.reliability.refundCount ?? 0),
      verifiedReviewsCount: Number(
        raw.verifiedReviewsCount ?? fallback?.reliability.verifiedReviewsCount ?? 0,
      ),
      avgRating: Number(raw.avgRating ?? fallback?.reliability.avgRating ?? 0),
      accountAgeMonths: months,
      accountAgeLabel:
        months >= 12
          ? `${Math.floor(months / 12)} yr ${months % 12} mo`
          : months > 0
            ? `${months} mo`
            : '< 1 mo',
    },
    reviews,
  }
}

function mapEvidence(raw: Record<string, unknown>): EvidenceItem {
  const roleStr = String(raw.submittedByRole || 'BUYER').toLowerCase()
  const typeStr = String(raw.type || 'SCREENSHOT').toLowerCase()
  return {
    id: String(raw.id || ''),
    submittedByRole: roleStr === 'seller' ? 'seller' : 'buyer',
    submittedByName: String(raw.submittedByName || ''),
    label: String(raw.label || 'Evidence'),
    fileName: String(raw.fileName || 'proof.png'),
    previewUrl: raw.previewUrl ? String(raw.previewUrl) : undefined,
    type:
      typeStr === 'document' || typeStr === 'video' || typeStr === 'receipt'
        ? typeStr
        : 'screenshot',
    note: String(raw.note || ''),
    timestamp: fmtDate(raw.createdAt),
  }
}

function mapBackendRoom(raw: Record<string, unknown>, existing?: DealRoom): DealRoom {
  const seller = raw.seller as Record<string, unknown> | undefined
  const buyer = raw.buyer as Record<string, unknown> | undefined
  const statusStr = String(raw.status || existing?.status || 'PROPOSAL_DRAFT').toLowerCase() as DealStatus
  const categoryStr = String(raw.category || existing?.category || 'TICKETS').toLowerCase() as DealCategory

  const proposalFields: ProposalField[] = Array.isArray(raw.proposalFields)
    ? (raw.proposalFields as Record<string, unknown>[]).map((f) => ({
        key: String(f.key || ''),
        label: String(f.label || ''),
        value: String(f.value || ''),
        maskedUntilLocked: Boolean(f.maskedUntilLocked),
      }))
    : existing?.proposalFields ?? []

  const checklist = Array.isArray(raw.checklistItems)
    ? (raw.checklistItems as Record<string, unknown>[]).map((c) => ({
        id: String(c.id || ''),
        label: String(c.label || ''),
        checked: Boolean(c.checked),
      }))
    : existing?.checklist ?? []

  const messages: ChatMessage[] = Array.isArray(raw.messages)
    ? (raw.messages as Record<string, unknown>[]).map((m) => ({
        id: String(m.id || ''),
        senderId: String(m.senderId || 'SYSTEM'),
        senderName: String(m.senderName || 'TrustMarket'),
        senderRole: String(m.senderRole || 'SYSTEM').toLowerCase() as ChatMessage['senderRole'],
        text: String(m.text || ''),
        attachmentName: m.attachmentName ? String(m.attachmentName) : undefined,
        attachmentPreview: m.attachmentPreview ? String(m.attachmentPreview) : undefined,
        timestamp: fmtTime(m.createdAt),
      }))
    : existing?.messages ?? []

  const evRaw = Array.isArray(raw.evidenceItems)
    ? (raw.evidenceItems as Record<string, unknown>[]).map(mapEvidence)
    : null

  return {
    id: String(raw.code || existing?.id || raw.id || ''),
    dbId: String(raw.id || existing?.dbId || ''),
    category: categoryStr === 'subscriptions' ? 'subscriptions' : 'tickets',
    title: String(raw.title || existing?.title || 'Deal Room'),
    price: Number(raw.price ?? existing?.price ?? 0),
    deliveryWindow: String(raw.deliveryWindow || existing?.deliveryWindow || 'Within 30 minutes'),
    providerName: String(raw.providerName || 'TrustPay Escrow'),
    status: statusStr,
    sellerId: String(raw.sellerId || seller?.id || existing?.sellerId || ''),
    sellerName: String(seller?.name || existing?.sellerName || 'Verified Seller'),
    sellerVerified:
      String(seller?.verificationStatus || (existing?.sellerVerified ? 'VERIFIED' : '')).toUpperCase() ===
      'VERIFIED',
    buyerId: raw.buyerId ? String(raw.buyerId) : buyer?.id ? String(buyer.id) : existing?.buyerId ?? null,
    buyerName: buyer?.name ? String(buyer.name) : existing?.buyerName ?? null,
    buyerVerified:
      String(buyer?.verificationStatus || (existing?.buyerVerified ? 'VERIFIED' : '')).toUpperCase() ===
      'VERIFIED',
    proposalFields,
    checklist,
    deliveryNote: raw.deliveryNote ? String(raw.deliveryNote) : undefined,
    deliveryProofFile: raw.deliveryProofFile ? String(raw.deliveryProofFile) : undefined,
    deliveryProofPreview: raw.deliveryProofUrl ? String(raw.deliveryProofUrl) : undefined,
    deliveryRevealedAt: raw.deliveryRevealedAt
      ? new Date(String(raw.deliveryRevealedAt)).getTime()
      : existing?.deliveryRevealedAt,
    inspectionWindowHours: Number(raw.inspectionWindowHours ?? 6),
    autoReleased: Boolean(raw.autoReleased ?? false),
    closedReason: raw.closedReason ? String(raw.closedReason) : undefined,
    durationDays: Number(raw.durationDays ?? existing?.durationDays ?? 7),
    validUntilMs: raw.validUntil
      ? new Date(String(raw.validUntil)).getTime()
      : existing?.validUntilMs,
    sellerSelfie: raw.sellerSelfieUrl ? String(raw.sellerSelfieUrl) : undefined,
    buyerSelfie: raw.buyerSelfieUrl ? String(raw.buyerSelfieUrl) : undefined,
    hasSellerSelfie: Boolean(raw.hasSellerSelfie ?? raw.sellerSelfieUrl ?? existing?.hasSellerSelfie),
    hasBuyerSelfie: Boolean(raw.hasBuyerSelfie ?? raw.buyerSelfieUrl ?? existing?.hasBuyerSelfie),
    sellerSelfieAt: raw.sellerSelfieAt ? fmtDate(raw.sellerSelfieAt) : undefined,
    buyerSelfieAt: raw.buyerSelfieAt ? fmtDate(raw.buyerSelfieAt) : undefined,
    paymentMethod:
      raw.paymentMethod === 'bKash' || raw.paymentMethod === 'SSLCommerz'
        ? raw.paymentMethod
        : undefined,
    paymentRef: raw.paymentRef ? String(raw.paymentRef) : undefined,
    messages,
    buyerEvidence: evRaw ? evRaw.filter((e) => e.submittedByRole === 'buyer') : existing?.buyerEvidence ?? [],
    sellerEvidence: evRaw ? evRaw.filter((e) => e.submittedByRole === 'seller') : existing?.sellerEvidence ?? [],
    buyerRating: raw.buyerRating !== null && raw.buyerRating !== undefined ? Number(raw.buyerRating) : undefined,
    buyerReviewComment: raw.buyerReviewComment ? String(raw.buyerReviewComment) : undefined,
    createdAt: fmtDate(raw.createdAt),
    updatedAt: fmtDate(raw.updatedAt || raw.createdAt),
  }
}

function mapBackendDispute(raw: Record<string, unknown>): DisputeRecord {
  const room = raw.room as Record<string, unknown> | undefined
  const buyer = raw.buyer as Record<string, unknown> | undefined
  const seller = raw.seller as Record<string, unknown> | undefined
  const items = Array.isArray(raw.evidenceItems)
    ? (raw.evidenceItems as Record<string, unknown>[]).map(mapEvidence)
    : []

  const catRaw = String(room?.category || 'TICKETS').toLowerCase()
  const statusRaw = String(raw.status || 'OPEN').toLowerCase() as DisputeStatus
  const resRaw = String(raw.resolution || 'PENDING').toLowerCase() as DisputeResolution

  return {
    id: String(raw.id || ''),
    roomId: String(room?.code || raw.roomId || ''),
    roomTitle: String(room?.title || 'Deal Room'),
    category: catRaw === 'subscriptions' ? 'subscriptions' : 'tickets',
    amount: Number(room?.price ?? 0),
    reason: String(raw.reason || ''),
    description: String(raw.description || ''),
    buyerId: String(raw.buyerId || buyer?.id || ''),
    buyerName: String(buyer?.name || 'Buyer'),
    sellerId: String(raw.sellerId || seller?.id || ''),
    sellerName: String(seller?.name || 'Seller'),
    autoReleasedDeal: Boolean(raw.autoReleasedDeal ?? room?.autoReleased ?? false),
    buyerEvidence: items.filter((e) => e.submittedByRole === 'buyer'),
    sellerEvidence: items.filter((e) => e.submittedByRole === 'seller'),
    status: statusRaw === 'investigating' || statusRaw === 'resolved' ? statusRaw : 'open',
    resolution: resRaw,
    adminNote: raw.adminNote ? String(raw.adminNote) : undefined,
    createdAt: fmtDate(raw.createdAt),
  }
}

function mapBackendVerification(v: Record<string, unknown>): VerificationSubmission {
  const rawStatus = String(v.status || 'PENDING').toLowerCase()
  const status: VerificationSubmission['status'] =
    rawStatus === 'verified' || rawStatus === 'approved'
      ? 'approved'
      : rawStatus === 'rejected'
        ? 'rejected'
        : 'pending'
  return {
    id: String(v.id || ''),
    userId: String(v.userId || ''),
    userName: String(v.fullName || ''),
    email: String(v.email || ''),
    phone: String(v.phone || ''),
    city: String(v.city || ''),
    nidNumber: String(v.nidNumber || ''),
    nidFrontCaptured: Boolean(v.nidFrontUrl),
    nidBackCaptured: Boolean(v.nidBackUrl),
    nidFrontPreview: String(v.nidFrontUrl || '').startsWith('data:') ? String(v.nidFrontUrl) : undefined,
    nidBackPreview: String(v.nidBackUrl || '').startsWith('data:') ? String(v.nidBackUrl) : undefined,
    selfieCaptured: Boolean(v.selfieCenterUrl),
    selfiePreview: String(v.selfieCenterUrl || '').startsWith('data:') ? String(v.selfieCenterUrl) : undefined,
    faceLeftPreview: String(v.selfieLeftUrl || '').startsWith('data:') ? String(v.selfieLeftUrl) : undefined,
    faceRightPreview: String(v.selfieRightUrl || '').startsWith('data:') ? String(v.selfieRightUrl) : undefined,
    livenessChecks: Array.isArray(v.livenessChecks) ? (v.livenessChecks as string[]) : [],
    matchScore: Number(v.matchScore ?? 98),
    govApiStatus: String(v.govApiStatus || 'MATCHED').toLowerCase() as VerificationSubmission['govApiStatus'],
    govApiRef: v.govApiRef ? String(v.govApiRef) : undefined,
    govApiCheckedAt: v.govApiCheckedAt ? fmtDate(v.govApiCheckedAt) : undefined,
    status,
    submittedAt: fmtDate(v.createdAt),
    slaHours: status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : '24–48h SLA',
    adminNote: v.adminNote ? String(v.adminNote) : undefined,
  }
}

function mapBackendNotification(n: Record<string, unknown>): NotificationItem {
  const t = String(n.type || 'SYSTEM').toLowerCase()
  return {
    id: String(n.id || ''),
    toUserId: String(n.toUserId || ''),
    fromName: String(n.fromName || 'TrustMarket'),
    type: t === 'invite' || t === 'warning' ? t : 'system',
    title: String(n.title || ''),
    message: String(n.message || ''),
    roomId: n.roomCode ? String(n.roomCode) : undefined,
    read: Boolean(n.read),
    createdAt: fmtTime(n.createdAt),
  }
}

function mapBackendAuditLog(l: Record<string, unknown>): AuditLog {
  const cat = String(l.category || 'security').toLowerCase()
  const validCat: AuditLog['category'] =
    cat === 'escrow' || cat === 'dispute' || cat === 'verification' || cat === 'room' || cat === 'auth'
      ? cat
      : 'security'
  return {
    id: String(l.id || ''),
    actor: String(l.actorName || 'System'),
    action: String(l.action || ''),
    target: String(l.target || ''),
    category: validCat,
    timestamp: fmtDate(l.createdAt),
  }
}

function isRoomLockedPrivate(room: DealRoom): boolean {
  return room.status !== 'proposal_draft'
}

function getInitialRoute(): NavRoute {
  if (typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/docs') {
    return 'docs'
  }
  return 'home'
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(emptyState)
  const [route, setRoute] = useState<NavRoute>(getInitialRoute)
  const [dataLoading, setDataLoading] = useState(true)
  const [apiBusy, setApiBusy] = useState(false)
  const [toast] = useState<string | null>(null)

  useEffect(() => subscribeApiBusy(setApiBusy), [])

  useEffect(() => {
    const onPop = () => setRoute(getInitialRoute())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-lang', state.lang)
  }, [state.lang])

  const showToast = useCallback((msg: string, type?: ToastType) => {
    if (type) {
      sonnerToast[type](msg)
      return
    }
    const lower = msg.toLowerCase()
    if (
      /(frozen|wrong|incorrect|invalid|failed|not found|rejected|error|blocked|expired|closed permanently|cannot|unreachable)/.test(
        lower,
      )
    ) {
      sonnerToast.error(msg)
    } else if (/(please log in|only the buyer|only the seller|complete e-kyc|strike|warning|locked)/.test(lower)) {
      sonnerToast.warning(msg)
    } else {
      sonnerToast.success(msg)
    }
  }, [])

  const mergeRooms = useCallback((prevRooms: DealRoom[], incoming: DealRoom[]) => {
    const byCode = new Map<string, DealRoom>()
    prevRooms.forEach((r) => byCode.set(r.id, r))
    incoming.forEach((r) => {
      const existing = byCode.get(r.id)
      byCode.set(r.id, {
        ...existing,
        ...r,
        buyerId: r.buyerId ?? existing?.buyerId ?? null,
        buyerName: r.buyerName ?? existing?.buyerName ?? null,
        buyerVerified: Boolean(r.buyerVerified || existing?.buyerVerified),
        hasSellerSelfie: Boolean(r.hasSellerSelfie || existing?.hasSellerSelfie),
        hasBuyerSelfie: Boolean(r.hasBuyerSelfie || existing?.hasBuyerSelfie),
        sellerSelfie: r.sellerSelfie ?? existing?.sellerSelfie,
        buyerSelfie: r.buyerSelfie ?? existing?.buyerSelfie,
        proposalFields: r.proposalFields.length ? r.proposalFields : existing?.proposalFields ?? [],
        checklist: r.checklist.length ? r.checklist : existing?.checklist ?? [],
        messages: r.messages.length ? r.messages : existing?.messages ?? [],
      })
    })
    return Array.from(byCode.values())
  }, [])

  const loadAuthenticatedData = useCallback(
    async (liveUser: UserProfile) => {
      const [myRoomsRes, notifRes, myDisputesRes, openRoomsRes, pubUsersRes] = await Promise.all([
        api.rooms.mine(),
        api.notifications.mine(),
        api.disputes.mine(),
        api.rooms.openList(),
        api.users.search(''),
      ])

      let nextRooms: DealRoom[] = []
      if (openRoomsRes.ok && Array.isArray(openRoomsRes.data)) {
        nextRooms = mergeRooms(nextRooms, openRoomsRes.data.map((r) => mapBackendRoom(r)))
      }
      if (myRoomsRes.ok && Array.isArray(myRoomsRes.data)) {
        nextRooms = mergeRooms(nextRooms, myRoomsRes.data.map((r) => mapBackendRoom(r)))
      }

      const nextNotifications =
        notifRes.ok && Array.isArray(notifRes.data)
          ? notifRes.data.map(mapBackendNotification)
          : []

      let nextDisputes =
        myDisputesRes.ok && Array.isArray(myDisputesRes.data)
          ? myDisputesRes.data.map(mapBackendDispute)
          : []

      let nextAccounts =
        pubUsersRes.ok && Array.isArray(pubUsersRes.data)
          ? pubUsersRes.data.map((u) => mapBackendUser(u))
          : []

      let nextVerifications: VerificationSubmission[] = []
      let nextAuditLogs: AuditLog[] = []

      if (liveUser.role === 'admin') {
        const [adminUsersRes, kycRes, adminDisputesRes, logsRes] = await Promise.all([
          api.users.adminList(),
          api.verifications.adminList(),
          api.disputes.adminList(),
          api.admin.auditLogs(),
        ])
        if (adminUsersRes.ok && Array.isArray(adminUsersRes.data)) {
          nextAccounts = adminUsersRes.data.map((u) => mapBackendUser(u))
        }
        if (kycRes.ok && Array.isArray(kycRes.data)) {
          nextVerifications = kycRes.data.map(mapBackendVerification)
        }
        if (adminDisputesRes.ok && Array.isArray(adminDisputesRes.data)) {
          nextDisputes = adminDisputesRes.data.map(mapBackendDispute)
        }
        if (logsRes.ok && Array.isArray(logsRes.data)) {
          nextAuditLogs = logsRes.data.map(mapBackendAuditLog)
        }
      }

      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: liveUser,
        accounts: nextAccounts,
        rooms: nextRooms,
        notifications: nextNotifications,
        disputes: nextDisputes,
        verifications: nextVerifications,
        auditLogs: nextAuditLogs,
      }))
    },
    [mergeRooms],
  )

  const refreshFromServer = useCallback(async (skipAuthCheck = false) => {
    setDataLoading(true)
    try {
      if (!skipAuthCheck) {
        const meRes = await api.auth.me()
        if (meRes.ok && meRes.data) {
          const liveUser = mapBackendUser(meRes.data)
          await loadAuthenticatedData(liveUser)
          return
        }
      }

      const [pubUsersRes, openRoomsRes] = await Promise.all([
        api.users.search(''),
        api.rooms.openList(),
      ])
      setState((prev) => ({
        ...prev,
        isAuthenticated: false,
        user: INITIAL_USER,
        activeRoomId: null,
        accounts:
          pubUsersRes.ok && Array.isArray(pubUsersRes.data)
            ? pubUsersRes.data.map((u) => mapBackendUser(u))
            : [],
        rooms:
          openRoomsRes.ok && Array.isArray(openRoomsRes.data)
            ? openRoomsRes.data.map((r) => mapBackendRoom(r))
            : [],
        disputes: [],
        verifications: [],
        notifications: [],
        auditLogs: [],
      }))
    } finally {
      setDataLoading(false)
    }
  }, [loadAuthenticatedData])

  // On app boot: purge any legacy localStorage keys and hydrate 100% from PostgreSQL
  useEffect(() => {
    purgeLegacyLocalStorage()
    const id = window.setTimeout(() => void refreshFromServer(), 0)
    return () => window.clearTimeout(id)
  }, [refreshFromServer])

  const setLang = useCallback((lang: Lang) => setState((prev) => ({ ...prev, lang })), [])

  const navigate = useCallback((next: NavRoute) => {
    setRoute(next)
    if (typeof window !== 'undefined') {
      const nextPath = next === 'docs' ? '/docs' : '/'
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath)
      }
    }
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

  const resolveRoomKey = useCallback(
    (roomIdOrCode: string) => {
      const r = state.rooms.find(
        (x) => x.id.toUpperCase() === roomIdOrCode.toUpperCase() || x.dbId === roomIdOrCode,
      )
      return r?.dbId || roomIdOrCode
    },
    [state.rooms],
  )

  const openRoom = useCallback(
    async (roomId: string) => {
      const normalized = roomId.trim().toUpperCase()
      if (!state.isAuthenticated) {
        const msg = 'Please log in first to enter a Deal Room.'
        sonnerToast.warning(msg)
        setRoute('login')
        return { ok: false, error: msg }
      }
      if (state.user.accountState === 'frozen') {
        const msg = 'Your account is frozen.'
        sonnerToast.error(msg)
        return { ok: false, error: msg }
      }
      if (state.user.role !== 'admin' && state.user.verificationStatus !== 'verified') {
        const msg = 'Complete Identity Verification (e-KYC) in your Dashboard before entering any Deal Room.'
        sonnerToast.warning(msg)
        return { ok: false, error: msg }
      }

      const res = await api.rooms.get(normalized)
      if (!res.ok || !res.data) {
        const msg = res.message || `Room "${normalized}" not found.`
        sonnerToast.error(msg)
        return { ok: false, error: msg }
      }

      const liveRoom = mapBackendRoom(res.data)
      setState((prev) => ({
        ...prev,
        activeRoomId: liveRoom.id,
        rooms: mergeRooms(prev.rooms, [liveRoom]),
      }))
      setRoute('room')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return { ok: true }
    },
    [state.isAuthenticated, state.user, mergeRooms],
  )

  const joinRoomByCode = useCallback(
    async (code: string) => {
      const normalized = code.trim().toUpperCase()
      if (!normalized) return { ok: false, error: 'Enter a Deal Room ID.' }
      return openRoom(normalized)
    },
    [openRoom],
  )

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      const res = await api.auth.login(email.trim().toLowerCase(), password.trim())
      if (!res.ok || !res.data?.user) {
        const error = res.message || 'Could not sign in.'
        sonnerToast.error(error)
        return {
          ok: false,
          error,
          requiresEmailVerification: /email not verified/i.test(error),
        }
      }

      setTokens(res.data.accessToken, res.data.refreshToken)
      const liveUser = mapBackendUser(res.data.user)
      await loadAuthenticatedData(liveUser)
      sonnerToast.success(`Signed in as ${liveUser.name}!`)
      setRoute('dashboard')
      return { ok: true }
    },
    [loadAuthenticatedData],
  )

  const registerAccount = useCallback(
    async (payload: {
      name: string
      email: string
      phone: string
      city: string
      password: string
    }): Promise<ActionResult> => {
      const res = await api.auth.register({
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        phone: payload.phone.trim(),
        city: payload.city.trim(),
        password: payload.password,
      })

      if (!res.ok || !res.data) {
        const error = res.message || 'Could not register account.'
        sonnerToast.error(error)
        return { ok: false, error }
      }

      // Case 1: Real email OTP delivered -> user must verify 6-digit OTP
      if (res.data.requiresEmailVerification) {
        sonnerToast.success(`A 6-digit OTP was sent to ${payload.email.trim()}.`)
        return {
          ok: true,
          requiresEmailVerification: true,
          emailSent: true,
        }
      }

      // Case 2: No HTTPS email API / SMTP blocked -> backend saved & verified user in PostgreSQL cleanly
      if (res.data.accessToken) {
        setTokens(res.data.accessToken, res.data.refreshToken)
      }
      const liveUser = mapBackendUser(res.data.user)
      await loadAuthenticatedData(liveUser)
      sonnerToast.success(`Welcome ${liveUser.name}! Account registered & saved to database.`)
      setRoute('dashboard')
      return {
        ok: true,
        requiresEmailVerification: false,
        emailSent: false,
        emailError: res.data.emailError,
      }
    },
    [loadAuthenticatedData],
  )

  const verifyEmailOtp = useCallback(
    async (email: string, otp: string): Promise<ActionResult> => {
      const res = await api.auth.verifyEmail(email.trim().toLowerCase(), otp.trim())
      if (!res.ok || !res.data?.user) {
        const error = res.message || 'Incorrect or expired OTP.'
        sonnerToast.error(error)
        return { ok: false, error }
      }
      setTokens(res.data.accessToken, res.data.refreshToken)
      const liveUser = mapBackendUser(res.data.user)
      await loadAuthenticatedData(liveUser)
      sonnerToast.success('Email verified! Welcome to TrustMarket.')
      setRoute('dashboard')
      return { ok: true }
    },
    [loadAuthenticatedData],
  )

  const logout = useCallback(async () => {
    try {
      await api.auth.logout()
    } catch {
      // ignore logout network errors and clear local session state immediately
    }
    clearTokens()
    // Reset authenticated UI state immediately before fetching public data
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
      user: INITIAL_USER,
      activeRoomId: null,
      disputes: [],
      verifications: [],
      notifications: [],
      auditLogs: [],
    }))
    navigate('home')
    await refreshFromServer(true)
    sonnerToast.success('Signed out safely.')
  }, [navigate, refreshFromServer])

  const submitIdentityVerification = useCallback(
    async (payload: SubmitIdentityPayload): Promise<string | null> => {
      const res = await api.verifications.submit({
        fullName: payload.name,
        email: payload.email,
        phone: payload.phone,
        city: payload.city,
        nidNumber: payload.nidNumber.trim(),
        nidFrontUrl: payload.nidFrontPreview || 'sim://nid-front',
        nidBackUrl: payload.nidBackPreview || 'sim://nid-back',
        selfieCenterUrl: payload.selfiePreview || 'sim://face-center',
        selfieLeftUrl: payload.faceLeftPreview || 'sim://face-left',
        selfieRightUrl: payload.faceRightPreview || 'sim://face-right',
        livenessChecks: payload.livenessChecks,
      })
      if (!res.ok || !res.data) {
        sonnerToast.error(res.message || 'Could not submit verification.')
        return null
      }
      await refreshFromServer()
      sonnerToast.success('e-KYC submitted & saved! Admin review takes 24–48 hours.')
      return String(res.data.id || '')
    },
    [refreshFromServer],
  )

  const runGovApiCheck = useCallback(
    async (verificationId: string) => {
      const res = await api.verifications.govCheck(verificationId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Gov API check failed.')
        return
      }
      sonnerToast.success('BD Gov API verified: MATCHED ✓')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const approveVerification = useCallback(
    async (id: string) => {
      const res = await api.verifications.decision(id, 'APPROVE')
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not approve verification.')
        return
      }
      sonnerToast.success('User verified & saved to database!')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const rejectVerification = useCallback(
    async (id: string, note: string) => {
      const res = await api.verifications.decision(id, 'REJECT', note)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not reject verification.')
        return
      }
      sonnerToast.warning('Verification rejected.')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const issueStrike = useCallback(
    async (userId: string, reason: string) => {
      const res = await api.admin.strike(userId, reason)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not issue strike.')
        return
      }
      sonnerToast.warning(res.message || 'Strike issued & saved to database.')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const freezeAccountPermanent = useCallback(
    async (userId: string) => {
      const res = await api.admin.freeze(userId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not freeze account.')
        return
      }
      sonnerToast.error('Account frozen & active deals held.')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const unfreezeAccount = useCallback(
    async (userId: string, resetStrikes = false) => {
      const res = await api.admin.unfreeze(userId, resetStrikes)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not unfreeze account.')
        return
      }
      sonnerToast.success('Account unlocked & suspension lifted!')
      await refreshFromServer()
    },
    [refreshFromServer],
  )

  const sendRoomInvite = useCallback(async (roomId: string, targetUserId: string) => {
    const res = await api.notifications.invite(roomId, targetUserId)
    if (!res.ok) {
      sonnerToast.error(res.message || 'Could not send invite.')
      return { ok: false, error: res.message }
    }
    sonnerToast.success(res.message || 'Invite sent!')
    return { ok: true }
  }, [])

  const markNotificationRead = useCallback(async (notifId: string) => {
    const res = await api.notifications.markRead(notifId)
    if (res.ok) {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
      }))
    }
  }, [])

  const reloadRoom = useCallback(
    async (codeOrId: string) => {
      const res = await api.rooms.get(codeOrId)
      if (res.ok && res.data) {
        const live = mapBackendRoom(res.data)
        setState((prev) => ({ ...prev, rooms: mergeRooms(prev.rooms, [live]) }))
      }
    },
    [mergeRooms],
  )

  const createDealRoom = useCallback(
    async (payload: CreateRoomPayload, openAfter = true): Promise<DealRoom | null> => {
      if (!state.isAuthenticated) {
        sonnerToast.warning('Please log in first.')
        setRoute('login')
        return null
      }
      const res = await api.rooms.create({
        category: payload.category.toUpperCase(),
        title: payload.title,
        price: payload.price,
        deliveryWindow: payload.deliveryWindow,
        durationDays: payload.durationDays,
        proposalFields: payload.proposalFields.map((f) => ({
          key: f.key,
          label: f.label,
          value: f.value,
          maskedUntilLocked: Boolean(f.maskedUntilLocked),
        })),
        checklistLabels: payload.checklistLabels,
        sellerSelfieUrl: payload.sellerSelfie,
      })
      if (!res.ok || !res.data) {
        sonnerToast.error(res.message || 'Could not create Deal Room.')
        return null
      }
      const created = mapBackendRoom(res.data)
      setState((prev) => ({
        ...prev,
        rooms: mergeRooms(prev.rooms, [created]),
        activeRoomId: created.id,
      }))
      if (openAfter) setRoute('room')
      sonnerToast.success(`Room ${created.id} created & saved to database!`)
      return created
    },
    [state.isAuthenticated, mergeRooms],
  )

  const saveBuyerEntrySelfie = useCallback(
    async (roomId: string, selfieDataUrl: string) => {
      const dbId = resolveRoomKey(roomId)
      // Optimistically unlock the room UI immediately so the Buyer is NEVER blocked
      // while the selfie uploads in the background!
      setState((prev) => ({
        ...prev,
        rooms: prev.rooms.map((r) =>
          r.id === roomId
            ? {
                ...r,
                buyerId: r.buyerId ?? prev.user.id,
                buyerName: r.buyerName ?? prev.user.name,
                buyerVerified: prev.user.verificationStatus === 'verified',
                hasBuyerSelfie: true,
              }
            : r,
        ),
      }))
      window.scrollTo({ top: 0, behavior: 'smooth' })
      const res = await api.rooms.entrySelfie(dbId, selfieDataUrl)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not save entry selfie.')
        return
      }
      sonnerToast.success('Private entry selfie saved (Admin only).')
      void reloadRoom(roomId)
    },
    [resolveRoomKey, reloadRoom],
  )

  const acceptAndLockProposal = useCallback(
    async (roomId: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.lock(dbId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not lock deal.')
        return
      }
      await reloadRoom(roomId)
      sonnerToast.success('Deal locked in database!')
    },
    [resolveRoomKey, reloadRoom],
  )

  const fundEscrow = useCallback(
    async (roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.pay(dbId, method, paymentRef)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Payment failed.')
        return
      }
      await reloadRoom(roomId)
      sonnerToast.success(`TrustPay received payment via ${method}!`)
    },
    [resolveRoomKey, reloadRoom],
  )

  const submitDeliveryProof = useCallback(
    async (roomId: string, note: string, fileName: string, previewUrl?: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.deliver(dbId, { deliveryNote: note, fileName, previewUrl })
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not submit delivery.')
        return
      }
      await reloadRoom(roomId)
      sonnerToast.success('Delivery sent & sealed in database!')
    },
    [resolveRoomKey, reloadRoom],
  )

  const revealDelivery = useCallback(
    async (roomId: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.reveal(dbId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not reveal delivery.')
        return
      }
      await reloadRoom(roomId)
      sonnerToast.success('Revealed! 6-hour timer started.')
    },
    [resolveRoomKey, reloadRoom],
  )

  const autoCloseExpiredRoom = useCallback(
    async (roomId: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.expire(dbId)
      if (res.ok) {
        await reloadRoom(roomId)
      }
    },
    [resolveRoomKey, reloadRoom],
  )

  const fastForwardInspectionExpiry = useCallback(
    async (roomId: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.expire(dbId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not expire timer.')
        return
      }
      await reloadRoom(roomId)
      sonnerToast.warning('6-hour timer expired — payment auto-released & deal closed.')
    },
    [resolveRoomKey, reloadRoom],
  )

  const toggleChecklistItem = useCallback(
    async (roomId: string, itemId: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.toggleCheck(dbId, itemId)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not update checklist.')
        return
      }
      await reloadRoom(roomId)
    },
    [resolveRoomKey, reloadRoom],
  )

  const confirmAndRelease = useCallback(
    async (roomId: string, rating: number, comment: string) => {
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.confirm(dbId, rating, comment)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not release payment.')
        return
      }
      await reloadRoom(roomId)
      await refreshFromServer()
      sonnerToast.success('Payment released to Seller & review saved!')
    },
    [resolveRoomKey, reloadRoom, refreshFromServer],
  )

  const sendRoomMessage = useCallback(
    async (roomId: string, text: string, attachment?: { name: string; preview?: string }) => {
      if (!text.trim() && !attachment) return
      const dbId = resolveRoomKey(roomId)
      const res = await api.rooms.sendMessage(dbId, {
        text: text.trim() || `Sent file: ${attachment?.name ?? ''}`,
        attachmentName: attachment?.name,
        attachmentPreview: attachment?.preview,
      })
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not send message.')
        return
      }
      await reloadRoom(roomId)
    },
    [resolveRoomKey, reloadRoom],
  )

  const signalTyping = useCallback((_roomId: string) => {
    // Ephemeral typing hint (no localStorage or DB write per keystroke)
  }, [])

  const submitRoomDispute = useCallback(
    async (payload: {
      roomId: string
      reason: string
      description: string
      evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
    }) => {
      const dbId = resolveRoomKey(payload.roomId)
      const res = await api.disputes.create({
        roomId: dbId,
        reason: payload.reason,
        description: payload.description,
        evidence: payload.evidence,
      })
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not file dispute.')
        return { ok: false, error: res.message }
      }
      await refreshFromServer()
      sonnerToast.success('Complaint saved to database & sent to Admin.')
      return { ok: true }
    },
    [resolveRoomKey, refreshFromServer],
  )

  const addDisputeEvidence = useCallback(
    async (disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => {
      const res = await api.disputes.addEvidence(disputeId, evidence)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not attach evidence.')
        return
      }
      await refreshFromServer()
      sonnerToast.success('Evidence saved to database.')
    },
    [refreshFromServer],
  )

  const resolveDispute = useCallback(
    async (id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => {
      const res = await api.disputes.resolve(id, resolution.toUpperCase(), adminNote)
      if (!res.ok) {
        sonnerToast.error(res.message || 'Could not resolve dispute.')
        return
      }
      await refreshFromServer()
      sonnerToast.success('Dispute resolved & saved to database!')
    },
    [refreshFromServer],
  )

  const resetDemoState = useCallback(async () => {
    purgeLegacyLocalStorage()
    await refreshFromServer()
    sonnerToast.info('Refreshed live data from database.')
  }, [refreshFromServer])

  return (
    <AppContext.Provider
      value={{
        ...state,
        route,
        dataLoading,
        apiBusy,
        refreshFromServer,
        setLang,
        navigate,
        canAccessRoom,
        openRoom,
        joinRoomByCode,
        toast,
        showToast,
        login,
        registerAccount,
        verifyEmailOtp,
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
        unreadNotificationsCount: state.notifications.filter(
          (n) => n.toUserId === state.user.id && !n.read,
        ).length,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
