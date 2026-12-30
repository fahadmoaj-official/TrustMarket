import { createContext, useContext } from 'react'
import type {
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
  user: UserProfile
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
}

export interface AppContextValue extends AppState {
  route: NavRoute
  navigate: (route: NavRoute) => void
  toast: string | null
  showToast: (msg: string) => void
  submitIdentityVerification: (payload: SubmitIdentityPayload) => string
  submitSellerShopRequest: (payload: SubmitSellerShopPayload) => string
  approveVerification: (id: string) => void
  rejectVerification: (id: string, note: string) => void
  placeEscrowOrder: (product: Product, quantity: number) => Order | null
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
  resetDemoState: () => void
  pendingVerificationCount: number
  openDisputeCount: number
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
