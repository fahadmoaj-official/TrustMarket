import { createContext, useContext } from 'react'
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

export interface AppState {
  isAuthenticated: boolean
  user: UserProfile
  accounts: UserProfile[]
  products: Product[]
  orders: Order[]
  disputes: DisputeReport[]
  verifications: VerificationSubmission[]
  auditLogs: AuditLog[]
}

export interface SubmitIdentityPayload {
  name: string
  email: string
  phone: string
  city: string
  nidNumber: string
  nidFrontPreview?: string
  nidBackPreview?: string
  selfiePreview?: string
  livenessChecks: string[]
}

export interface SubmitSellerShopPayload {
  shopName: string
  shopCategory: string
  pickupAddress: string
  tradeLicense?: string
  tinNumber?: string
}

export interface AppContextValue extends AppState {
  route: NavRoute
  navigate: (route: NavRoute) => void
  toast: string | null
  showToast: (msg: string) => void
  login: (email: string, password: string) => { ok: boolean; error?: string; role?: AccountRole }
  registerAccount: (payload: {
    name: string
    email: string
    phone: string
    city: string
    password: string
    role: 'client' | 'buyer' | 'seller'
  }) => { ok: boolean; error?: string }
  logout: () => void
  submitIdentityVerification: (payload: SubmitIdentityPayload) => string
  submitSellerShopRequest: (payload: SubmitSellerShopPayload) => string
  approveVerification: (id: string) => void
  rejectVerification: (id: string, note: string) => void
  toggleSuspendAccount: (userId: string) => void
  placeEscrowOrder: (product: Product, quantity: number) => Order | null
  sellerShipOrder: (orderId: string, courierName: string, trackingCode: string) => void
  advanceOrderToInspection: (orderId: string) => void
  confirmOrderDelivery: (orderId: string) => void
  submitDispute: (payload: {
    orderId: string
    reason: string
    description: string
    evidence: DisputeEvidence[]
  }) => void
  resolveDispute: (
    id: string,
    resolution: Exclude<DisputeResolution, 'pending'>,
    adminNote: string,
  ) => void
  addSellerProduct: (payload: {
    title: string
    category: string
    price: number
    stock: number
    description: string
    deliveryDays: string
    image: string
  }) => void
  updateSellerProduct: (id: string, patch: Partial<Pick<Product, 'price' | 'stock' | 'active'>>) => void
  deleteSellerProduct: (id: string) => void
  resetDemoState: () => void
  pendingVerificationCount: number
  openDisputeCount: number
  activeUserCount: number
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
