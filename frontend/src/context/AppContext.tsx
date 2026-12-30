import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  DEMO_ACCOUNTS,
  INITIAL_USER,
  SEED_AUDIT_LOGS,
  SEED_DISPUTES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_VERIFICATIONS,
} from '../data/seed'
import type {
  AccountRole,
  AuditLog,
  DisputeEvidence,
  DisputeReport,
  DisputeResolution,
  NavRoute,
  Order,
  Product,
  UserProfile,
  VerificationSubmission,
} from '../types'
import {
  AppContext,
  type AppState,
  type SubmitIdentityPayload,
  type SubmitSellerShopPayload,
} from './useApp'

const STORAGE_KEY = 'trustmarket_state_v2'

function defaultState(): AppState {
  return {
    isAuthenticated: false,
    user: INITIAL_USER,
    accounts: DEMO_ACCOUNTS,
    products: SEED_PRODUCTS.map((p) => ({ ...p, active: true })),
    orders: SEED_ORDERS,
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
      if (parsed.accounts && parsed.products && parsed.orders) {
        return { ...defaultState(), ...parsed }
      }
    }
  } catch {
    // ignore storage errors
  }
  return defaultState()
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
      // ignore storage quota limits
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

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase()
      const match = state.accounts.find(
        (acc) => acc.email.toLowerCase() === normalized,
      )
      if (!match) {
        return { ok: false, error: 'Account not found. Try one of the quick demo logins below.' }
      }
      if ((match.password ?? '') !== password.trim()) {
        return { ok: false, error: 'Incorrect password. Use the quick demo button to autofill.' }
      }
      if (match.accountState === 'suspended') {
        return { ok: false, error: 'This account has been suspended by an administrator.' }
      }
      const updatedUser: UserProfile = {
        ...match,
        onlineNow: true,
        lastActive: 'Online now',
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: match.name,
        action: `Signed into ${match.role.toUpperCase()} portal`,
        target: match.id,
        category: 'auth',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: updatedUser,
        accounts: prev.accounts.map((a) => (a.id === match.id ? updatedUser : a)),
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Welcome back, ${match.name} (${match.role.toUpperCase()})!`)
      setRoute('dashboard')
      return { ok: true, role: match.role as AccountRole }
    },
    [state.accounts, showToast],
  )

  const registerAccount = useCallback(
    (payload: {
      name: string
      email: string
      phone: string
      city: string
      password: string
      role: 'client' | 'buyer' | 'seller'
    }) => {
      const normalized = payload.email.trim().toLowerCase()
      if (state.accounts.some((a) => a.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' }
      }
      const id = `USR-${Math.floor(1000 + Math.random() * 8999)}`
      const newAccount: UserProfile = {
        id,
        name: payload.name.trim(),
        email: normalized,
        phone: payload.phone.trim(),
        city: payload.city,
        role: payload.role,
        password: payload.password,
        onlineNow: true,
        accountState: 'active',
        nidMasked: 'Not submitted',
        verificationStatus: 'unverified',
        sellerStatus: 'none',
        joinedAt: nowLabel(),
        totalOrders: 0,
        totalSpentOrEarned: 0,
        lastActive: 'Online now',
      }
      const log: AuditLog = {
        id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
        actor: newAccount.name,
        action: `Registered new ${payload.role} account (unverified)`,
        target: id,
        category: 'auth',
        timestamp: nowLabel(),
      }
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        user: newAccount,
        accounts: [newAccount, ...prev.accounts],
        auditLogs: [log, ...prev.auditLogs],
      }))
      showToast(`Account created! Complete live identity verification to unlock transactions.`)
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
          auditLogs: [log, ...prev.auditLogs],
        }
      })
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
        livenessChecks: [
          'Existing NID Verified',
          'Shop Location Declared',
          payload.tradeLicense ? 'Trade License Provided' : 'Micro-Seller Pledge',
        ],
        matchScore: 99.0,
        requestType: 'seller_shop',
        shopName: payload.shopName,
        shopCategory: payload.shopCategory,
        tradeLicense: payload.tradeLicense,
        tinNumber: payload.tinNumber,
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
      setState((prev) => {
        const updatedUser: UserProfile = {
          ...prev.user,
          sellerStatus: 'pending',
          shopName: payload.shopName,
          shopCategory: payload.shopCategory,
          pickupAddress: payload.pickupAddress,
          tradeLicense: payload.tradeLicense,
          tinNumber: payload.tinNumber,
        }
        return {
          ...prev,
          user: updatedUser,
          accounts: prev.accounts.map((a) => (a.id === prev.user.id ? updatedUser : a)),
          verifications: [submission, ...prev.verifications],
          auditLogs: [log, ...prev.auditLogs],
        }
      })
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
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.role === 'admin' ? prev.user.name : 'Admin Console',
          action:
            target.requestType === 'seller_shop'
              ? `Approved Verified Seller storefront "${target.shopName}"`
              : `Approved identity verification & granted TrustMark badge to ${target.userName}`,
          target: id,
          category: 'verification',
          timestamp: nowLabel(),
        }
        const patchUser = (u: UserProfile): UserProfile => {
          if (u.id !== target.userId) return u
          return {
            ...u,
            verificationStatus: 'verified',
            verifiedAt: u.verifiedAt ?? nowLabel(),
            role:
              target.requestType === 'seller_shop'
                ? 'seller'
                : u.role === 'client'
                  ? 'buyer'
                  : u.role,
            sellerStatus:
              target.requestType === 'seller_shop' ? 'verified' : u.sellerStatus,
          }
        }
        return {
          ...prev,
          user: patchUser(prev.user),
          accounts: prev.accounts.map(patchUser),
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, status: 'approved', slaHours: 'Approved just now' } : v,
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
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.role === 'admin' ? prev.user.name : 'Admin Console',
          action: `Rejected verification ${id}: ${note}`,
          target: id,
          category: 'verification',
          timestamp: nowLabel(),
        }
        const patchUser = (u: UserProfile): UserProfile => {
          if (u.id !== target.userId) return u
          return {
            ...u,
            verificationStatus:
              target.requestType === 'identity' ? 'rejected' : u.verificationStatus,
            sellerStatus: target.requestType === 'seller_shop' ? 'none' : u.sellerStatus,
          }
        }
        return {
          ...prev,
          user: patchUser(prev.user),
          accounts: prev.accounts.map(patchUser),
          verifications: prev.verifications.map((v) =>
            v.id === id ? { ...v, status: 'rejected', adminNote: note, slaHours: 'Rejected' } : v,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Verification request marked as rejected.')
    },
    [showToast],
  )

  const toggleSuspendAccount = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.accounts.find((a) => a.id === userId)
        if (!target || target.role === 'admin') return prev
        const nextState = target.accountState === 'suspended' ? 'active' : 'suspended'
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.name,
          action:
            nextState === 'suspended'
              ? `Suspended account ${target.name} (${target.role})`
              : `Reactivated account ${target.name} (${target.role})`,
          target: target.id,
          category: 'security',
          timestamp: nowLabel(),
        }
        return {
          ...prev,
          accounts: prev.accounts.map((a) =>
            a.id === userId
              ? {
                  ...a,
                  accountState: nextState,
                  onlineNow: nextState === 'suspended' ? false : a.onlineNow,
                }
              : a,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast('Account status updated and logged.')
    },
    [showToast],
  )

  const placeEscrowOrder = useCallback(
    (product: Product, quantity: number) => {
      if (!state.isAuthenticated) {
        showToast('Please sign in first to place an order.')
        setRoute('login')
        return null
      }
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
    [state.isAuthenticated, state.user, showToast],
  )

  const sellerShipOrder = useCallback(
    (orderId: string, courierName: string, trackingCode: string) => {
      setState((prev) => {
        const order = prev.orders.find((o) => o.id === orderId)
        if (!order) return prev
        const log: AuditLog = {
          id: `LOG-${Math.floor(1000 + Math.random() * 8999)}`,
          actor: prev.user.name,
          action: `Dispatched ${orderId} via ${courierName} (${trackingCode})`,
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
                  status: 'shipped',
                  courierName,
                  trackingCode,
                  updatedAt: nowLabel(),
                  timeline: [
                    { ...o.timeline[0], done: true, active: false },
                    { label: 'Seller Notified & Parcel Packed', time: nowLabel(), done: true },
                    { label: `Shipped via ${courierName}`, time: trackingCode, done: true, active: true },
                    { label: 'Buyer 48h Inspection Window', time: 'Starts on delivery', done: false },
                    { label: 'Escrow Payment Release to Seller', time: 'Awaiting Confirmation', done: false },
                  ],
                }
              : o,
          ),
          auditLogs: [log, ...prev.auditLogs],
        }
      })
      showToast(`Order ${orderId} marked as shipped! Buyer notified with tracking.`)
    },
    [showToast],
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
                  { label: 'Seller Notified & Verified Dispatch', time: 'Completed', done: true },
                  { label: 'Parcel Delivered via Verified Courier', time: nowLabel(), done: true },
                  { label: 'Buyer 48h Inspection Window Active', time: '48h remaining', done: false, active: true },
                  { label: 'Escrow Payment Release to Seller', time: 'Awaiting Confirmation', done: false },
                ],
              }
            : o,
        ),
      }))
      showToast('Delivery confirmed! Buyer 48-hour inspection slot is now open.')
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
        reporterRole: state.user.role === 'seller' ? 'Seller' : 'Buyer',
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
    [state.orders, state.user, showToast],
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
          actor: prev.user.name,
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
        active: true,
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

  const updateSellerProduct = useCallback(
    (id: string, patch: Partial<Pick<Product, 'price' | 'stock' | 'active'>>) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }))
      showToast('Product listing updated.')
    },
    [showToast],
  )

  const deleteSellerProduct = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }))
      showToast('Product removed from marketplace.')
    },
    [showToast],
  )

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setState(defaultState())
    setRoute('home')
    showToast('Demo state reset cleanly.')
  }, [showToast])

  const pendingVerificationCount = state.verifications.filter(
    (v) => v.status === 'pending',
  ).length
  const openDisputeCount = state.disputes.filter(
    (d) => d.status !== 'resolved',
  ).length
  const activeUserCount = state.accounts.filter((a) => a.onlineNow).length

  return (
    <AppContext.Provider
      value={{
        ...state,
        route,
        navigate,
        toast,
        showToast,
        login,
        registerAccount,
        logout,
        submitIdentityVerification,
        submitSellerShopRequest,
        approveVerification,
        rejectVerification,
        toggleSuspendAccount,
        placeEscrowOrder,
        sellerShipOrder,
        advanceOrderToInspection,
        confirmOrderDelivery,
        submitDispute,
        resolveDispute,
        addSellerProduct,
        updateSellerProduct,
        deleteSellerProduct,
        resetDemoState,
        pendingVerificationCount,
        openDisputeCount,
        activeUserCount,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}
