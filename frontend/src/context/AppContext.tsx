import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  INITIAL_USER,
  SEED_AUDIT_LOGS,
  SEED_DISPUTES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_VERIFICATIONS,
} from '../data/seed'
import type {
  AuditLog,
  DisputeEvidence,
  DisputeReport,
  DisputeResolution,
  NavRoute,
  Order,
  Product,
  VerificationSubmission,
} from '../types'
import {
  AppContext,
  type AppState,
  type SubmitIdentityPayload,
  type SubmitSellerShopPayload,
} from './useApp'

const STORAGE_KEY = 'trustmarket_state_v1'

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as AppState
    }
  } catch {
    // ignore storage errors
  }
  return {
    user: INITIAL_USER,
    products: SEED_PRODUCTS,
    orders: SEED_ORDERS,
    disputes: SEED_DISPUTES,
    verifications: SEED_VERIFICATIONS,
    auditLogs: SEED_AUDIT_LOGS,
  }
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

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState)
  const [route, setRoute] = useState<NavRoute>('home')
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // ignore quota errors if webcam previews are large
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
        requestType: 'identity',
        status: 'pending',
        submittedAt: nowLabel(),
        slaHours: '24–48h SLA',
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: payload.name,
        action: 'Submitted live-camera NID & facial liveness verification',
        target: id,
        category: 'verification',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          city: payload.city,
          nidMasked: masked,
          verificationStatus: 'pending',
        },
        verifications: [submission, ...prev.verifications],
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast('Identity verification submitted (24–48h review window).')
      return id
    },
    [state.user.id, showToast],
  )

  const submitSellerShopRequest = useCallback(
    (payload: SubmitSellerShopPayload) => {
      const id = `VER-SLR-${Math.floor(100 + Math.random() * 899)}`
      const submission: VerificationSubmission = {
        id,
        userId: state.user.id,
        userName: state.user.name,
        email: state.user.email,
        phone: state.user.phone,
        city: state.user.city,
        nidNumber: state.user.nidMasked,
        nidFrontCaptured: true,
        nidBackCaptured: true,
        selfieCaptured: true,
        livenessChecks: ['Existing NID Verified', 'Shop Location Declared', 'Anti-Fraud Pledge'],
        matchScore: 99.0,
        requestType: 'seller_shop',
        shopName: payload.shopName,
        shopCategory: payload.shopCategory,
        status: 'pending',
        submittedAt: nowLabel(),
        slaHours: '12–24h SLA',
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: state.user.name,
        action: `Requested extra seller storefront verification: ${payload.shopName}`,
        target: id,
        category: 'verification',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        user: {
          ...prev.user,
          sellerStatus: 'pending',
          shopName: payload.shopName,
          shopCategory: payload.shopCategory,
          pickupAddress: payload.pickupAddress,
        },
        verifications: [submission, ...prev.verifications],
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Seller shop request for "${payload.shopName}" sent to admin review.`)
      return id
    },
    [state.user, showToast],
  )

  const approveVerification = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.verifications.find((v) => v.id === id)
        if (!target) return prev
        const isCurrentUser = target.userId === prev.user.id
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: 'Admin Console',
          action:
            target.requestType === 'seller_shop'
              ? `Approved Verified Seller storefront "${target.shopName}"`
              : `Approved identity verification & granted TrustMark badge to ${target.userName}`,
          target: id,
          category: 'verification',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          user: isCurrentUser
            ? {
                ...prev.user,
                verificationStatus: 'verified',
                verifiedAt: prev.user.verifiedAt ?? nowLabel(),
                sellerStatus:
                  target.requestType === 'seller_shop'
                    ? 'verified'
                    : prev.user.sellerStatus,
              }
            : prev.user,
          verifications: prev.verifications.map((v) =>
            v.id === id
              ? { ...v, status: 'approved', slaHours: 'Approved just now' }
              : v,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Verification approved — TrustMark Verified Badge activated.')
    },
    [showToast],
  )

  const rejectVerification = useCallback(
    (id: string, note: string) => {
      setState((prev) => {
        const target = prev.verifications.find((v) => v.id === id)
        if (!target) return prev
        const isCurrentUser = target.userId === prev.user.id
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: 'Admin Console',
          action: `Rejected verification ${id}: ${note}`,
          target: id,
          category: 'verification',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          user: isCurrentUser
            ? {
                ...prev.user,
                verificationStatus:
                  target.requestType === 'identity'
                    ? 'rejected'
                    : prev.user.verificationStatus,
                sellerStatus:
                  target.requestType === 'seller_shop'
                    ? 'none'
                    : prev.user.sellerStatus,
              }
            : prev.user,
          verifications: prev.verifications.map((v) =>
            v.id === id
              ? { ...v, status: 'rejected', adminNote: note, slaHours: 'Rejected' }
              : v,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Verification request marked as rejected.')
    },
    [showToast],
  )

  const placeEscrowOrder = useCallback(
    (product: Product, quantity: number) => {
      if (state.user.verificationStatus !== 'verified') {
        showToast('Verify your identity first to place escrow-protected orders.')
        return null
      }
      const id = `ORD-${Math.floor(9000 + Math.random() * 999)}`
      const txn = `TXN-TM-${Math.floor(100000 + Math.random() * 899999)}`
      const total = product.price * quantity
      const order: Order = {
        id,
        transactionId: txn,
        productId: product.id,
        productTitle: product.title,
        productImage: product.image,
        quantity,
        unitPrice: product.price,
        totalAmount: total,
        escrowFee: 0,
        buyerId: state.user.id,
        buyerName: state.user.name,
        buyerVerified: true,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        sellerVerified: product.sellerVerified,
        status: 'escrow_held',
        trackingCode: `TMX-BD-${Math.floor(10000 + Math.random() * 89999)}`,
        courierName: 'Steadfast Verified Express',
        createdAt: nowLabel(),
        updatedAt: nowLabel(),
        inspectionDeadlineHours: 48,
        timeline: [
          { label: 'Payment Locked in TrustMarket Escrow', time: nowLabel(), done: true },
          { label: 'Seller Notified to Prepare Parcel', time: 'Pending dispatch', done: false, active: true },
          { label: 'Parcel Shipped via Verified Courier', time: 'Waiting', done: false },
          { label: 'Buyer 48h Inspection Window', time: 'Waiting', done: false },
          { label: 'Escrow Payment Release to Seller', time: 'Waiting', done: false },
        ],
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: state.user.name,
        action: `Locked ৳${total.toLocaleString('en-BD')} in escrow for ${product.title}`,
        target: txn,
        category: 'escrow',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Order ${id} created — payment safely held in TrustMarket Escrow!`)
      return order
    },
    [state.user, showToast],
  )

  const advanceOrderToInspection = useCallback(
    (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'inspection',
                updatedAt: nowLabel(),
                inspectionDeadlineHours: 48,
                timeline: [
                  { ...o.timeline[0], done: true, active: false },
                  { label: 'Seller Notified & Verified Dispatch', time: 'Simulated now', done: true },
                  { label: 'Parcel Delivered via Verified Courier', time: nowLabel(), done: true },
                  { label: 'Buyer 48h Inspection Window Active', time: '48h remaining', done: false, active: true },
                  { label: 'Escrow Payment Release to Seller', time: 'Awaiting Confirmation', done: false },
                ],
              }
            : o,
        ),
      }))
      showToast('Delivery simulated! Your 48-hour buyer inspection slot is now open.')
    },
    [showToast],
  )

  const confirmOrderDelivery = useCallback(
    (orderId: string) => {
      setState((prev) => {
        const order = prev.orders.find((o) => o.id === orderId)
        if (!order) return prev
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.name,
          action: `Confirmed delivery & released ৳${order.totalAmount.toLocaleString('en-BD')} to ${order.sellerName}`,
          target: order.transactionId,
          category: 'escrow',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'completed',
                  inspectionDeadlineHours: 0,
                  updatedAt: nowLabel(),
                  timeline: o.timeline.map((step, i) => ({
                    ...step,
                    done: true,
                    active: false,
                    time: i === 4 ? `Released ${nowLabel()}` : step.time,
                  })),
                }
              : o,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Delivery confirmed! Escrow payment released to the verified seller.')
    },
    [showToast],
  )

  const submitDispute = useCallback(
    (payload: {
      orderId: string
      reason: string
      description: string
      evidence: DisputeEvidence[]
    }) => {
      const order = state.orders.find((o) => o.id === payload.orderId)
      const id = `DSP-${Math.floor(410 + Math.random() * 580)}`
      const report: DisputeReport = {
        id,
        orderId: payload.orderId,
        transactionId: order?.transactionId ?? `TXN-TM-${Math.floor(100000 + Math.random() * 899999)}`,
        productTitle: order?.productTitle ?? 'Marketplace Transaction',
        amount: order?.totalAmount ?? 0,
        reporterName: state.user.name,
        reporterRole: 'Buyer',
        againstName: order?.sellerName ?? 'Seller Account',
        reason: payload.reason,
        description: payload.description,
        evidence: payload.evidence,
        status: 'submitted',
        resolution: 'pending',
        createdAt: nowLabel(),
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: state.user.name,
        action: `Opened fraud/dispute report on ${payload.orderId} — escrow frozen`,
        target: id,
        category: 'dispute',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        disputes: [report, ...prev.disputes],
        orders: prev.orders.map((o) =>
          o.id === payload.orderId ? { ...o, status: 'disputed', updatedAt: nowLabel() } : o,
        ),
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Dispute ${id} filed. Escrow funds are frozen pending admin investigation.`)
    },
    [state.orders, state.user.name, showToast],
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
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: 'Admin Console',
          action: `Resolved ${id} with action: ${resolution.replace('_', ' ')}`,
          target: target.orderId,
          category: 'dispute',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          disputes: prev.disputes.map((d) =>
            d.id === id ? { ...d, status: 'resolved', resolution, adminNote } : d,
          ),
          orders: prev.orders.map((o) =>
            o.id === target.orderId
              ? {
                  ...o,
                  status: resolution === 'release_seller' ? 'completed' : 'refunded',
                  updatedAt: nowLabel(),
                }
              : o,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Dispute resolved and recorded in immutable audit logs.')
    },
    [showToast],
  )

  const addSellerProduct = useCallback(
    (payload: {
      title: string
      category: string
      price: number
      stock: number
      description: string
      deliveryDays: string
      image: string
    }) => {
      const product: Product = {
        id: `PRD-${Math.floor(200 + Math.random() * 799)}`,
        title: payload.title,
        category: payload.category,
        price: payload.price,
        description: payload.description,
        image: payload.image,
        stock: payload.stock,
        rating: 5.0,
        reviewCount: 0,
        location: state.user.city,
        sellerId: state.user.id,
        sellerName: state.user.shopName ?? `${state.user.name} Store`,
        sellerVerified: true,
        sellerSince: '2026',
        deliveryDays: payload.deliveryDays,
        specs: ['Verified Seller Shop', 'Escrow Protected', '48h Inspection Slot'],
        reviews: [],
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: product.sellerName,
        action: `Listed new verified product "${payload.title}"`,
        target: product.id,
        category: 'escrow',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        products: [product, ...prev.products],
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`"${payload.title}" is now live in the verified marketplace!`)
    },
    [state.user, showToast],
  )

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setState({
      user: INITIAL_USER,
      products: SEED_PRODUCTS,
      orders: SEED_ORDERS,
      disputes: SEED_DISPUTES,
      verifications: SEED_VERIFICATIONS,
      auditLogs: SEED_AUDIT_LOGS,
    })
    showToast('Demo state reset to fresh unverified visitor.')
  }, [showToast])

  const pendingVerificationCount = state.verifications.filter(
    (v) => v.status === 'pending',
  ).length
  const openDisputeCount = state.disputes.filter(
    (d) => d.status !== 'resolved',
  ).length

  return (
    <AppContext.Provider
      value={{
        ...state,
        route,
        navigate,
        toast,
        showToast,
        submitIdentityVerification,
        submitSellerShopRequest,
        approveVerification,
        rejectVerification,
        placeEscrowOrder,
        advanceOrderToInspection,
        confirmOrderDelivery,
        submitDispute,
        resolveDispute,
        addSellerProduct,
        resetDemoState,
        pendingVerificationCount,
        openDisputeCount,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
