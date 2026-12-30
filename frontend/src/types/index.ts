export type NavRoute =
  | 'home'
  | 'marketplace'
  | 'verify'
  | 'disputes'
  | 'login'
  | 'dashboard'

export type AccountRole = 'admin' | 'buyer' | 'seller' | 'client'

export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'suspended'

export type SellerStatus = 'none' | 'pending' | 'verified'

export interface UserProfile {
  id: string
  name: string
  email: string
  phone: string
  city: string
  role: AccountRole
  password?: string
  onlineNow?: boolean
  accountState?: 'active' | 'suspended'
  nidMasked: string
  verificationStatus: VerificationStatus
  sellerStatus: SellerStatus
  shopName?: string
  shopCategory?: string
  pickupAddress?: string
  tradeLicense?: string
  tinNumber?: string
  verifiedAt?: string
  joinedAt: string
  totalOrders?: number
  totalSpentOrEarned?: number
  lastActive?: string
}

export interface ProductReview {
  id: string
  authorName: string
  authorVerified: boolean
  rating: number
  comment: string
  date: string
}

export interface Product {
  id: string
  title: string
  category: string
  price: number
  originalPrice?: number
  description: string
  image: string
  stock: number
  rating: number
  reviewCount: number
  location: string
  sellerId: string
  sellerName: string
  sellerVerified: boolean
  sellerSince: string
  deliveryDays: string
  specs: string[]
  reviews: ProductReview[]
  active?: boolean
}

export type OrderStatus =
  | 'escrow_held'
  | 'seller_notified'
  | 'shipped'
  | 'inspection'
  | 'completed'
  | 'disputed'
  | 'refunded'

export interface Order {
  id: string
  transactionId: string
  productId: string
  productTitle: string
  productImage: string
  quantity: number
  unitPrice: number
  totalAmount: number
  escrowFee: number
  buyerId: string
  buyerName: string
  buyerVerified: boolean
  sellerId: string
  sellerName: string
  sellerVerified: boolean
  status: OrderStatus
  trackingCode: string
  courierName: string
  createdAt: string
  updatedAt: string
  inspectionDeadlineHours: number
  timeline: {
    label: string
    time: string
    done: boolean
    active?: boolean
  }[]
}

export interface DisputeEvidence {
  id: string
  name: string
  type: 'image' | 'screenshot' | 'video' | 'receipt'
  size: string
}

export type DisputeStatus = 'submitted' | 'investigating' | 'resolved'
export type DisputeResolution =
  | 'pending'
  | 'refund_buyer'
  | 'release_seller'
  | 'account_suspended'

export interface DisputeReport {
  id: string
  orderId: string
  transactionId: string
  productTitle: string
  amount: number
  reporterName: string
  reporterRole: 'Buyer' | 'Seller'
  againstName: string
  reason: string
  description: string
  evidence: DisputeEvidence[]
  status: DisputeStatus
  resolution: DisputeResolution
  adminNote?: string
  createdAt: string
}

export interface VerificationSubmission {
  id: string
  userId: string
  userName: string
  email: string
  phone: string
  city: string
  nidNumber: string
  nidFrontCaptured: boolean
  nidBackCaptured: boolean
  nidFrontPreview?: string
  nidBackPreview?: string
  selfieCaptured: boolean
  selfiePreview?: string
  livenessChecks: string[]
  matchScore: number
  requestType: 'identity' | 'seller_shop'
  shopName?: string
  shopCategory?: string
  tradeLicense?: string
  tinNumber?: string
  status: 'pending' | 'approved' | 'rejected'
  submittedAt: string
  slaHours: string
  adminNote?: string
}

export interface AuditLog {
  id: string
  actor: string
  action: string
  target: string
  category: 'verification' | 'escrow' | 'dispute' | 'security' | 'auth'
  timestamp: string
}
