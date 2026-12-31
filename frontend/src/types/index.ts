export type NavRoute =
  | 'home'
  | 'rooms'
  | 'room'
  | 'disputes'
  | 'verify'
  | 'login'
  | 'dashboard'

export type AccountRole = 'admin' | 'user'

export type DealCategory = 'tickets' | 'subscriptions'

export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'suspended'

export interface ReviewItem {
  id: string
  fromName: string
  fromVerified: boolean
  rating: number
  comment: string
  category: DealCategory
  date: string
}

export interface ReliabilityStats {
  score: number // 0 - 100
  successfulSales: number
  successfulPurchases: number
  disputeCount: number
  refundCount: number
  verifiedReviewsCount: number
  avgRating: number
  accountAgeMonths: number
  accountAgeLabel: string
}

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
  verifiedAt?: string
  joinedAt: string
  lastActive?: string
  reliability: ReliabilityStats
  reviews: ReviewItem[]
}

export interface ProposalField {
  key: string
  label: string
  value: string
  maskedUntilLocked?: boolean
}

export interface ChecklistItem {
  id: string
  label: string
  checked: boolean
}

export interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  senderRole: 'buyer' | 'seller' | 'system'
  text: string
  attachmentName?: string
  attachmentPreview?: string
  timestamp: string
}

export interface EvidenceItem {
  id: string
  submittedByRole: 'buyer' | 'seller'
  submittedByName: string
  label: string
  fileName: string
  fileSize?: string
  previewUrl?: string
  type: 'screenshot' | 'document' | 'video' | 'receipt'
  note: string
  timestamp: string
}

export type DealStatus =
  | 'proposal_draft'
  | 'proposal_locked'
  | 'escrow_funded'
  | 'delivered'
  | 'completed'
  | 'disputed'
  | 'refunded'

export interface DealRoom {
  id: string // e.g., TM-TKT-204
  category: DealCategory
  title: string
  price: number
  deliveryWindow: string
  providerName: string // Authorized payment provider
  status: DealStatus
  sellerId: string
  sellerName: string
  sellerVerified: boolean
  buyerId: string | null
  buyerName: string | null
  buyerVerified: boolean
  proposalFields: ProposalField[]
  checklist: ChecklistItem[]
  deliveryNote?: string
  deliveryProofFile?: string
  deliveryProofPreview?: string
  deliveryRevealedAt?: number // epoch ms when Buyer clicked Reveal -> starts 6h countdown
  inspectionWindowHours?: number // default 6 hours
  sellerSelfie?: string // private deal-time photo (Admin & PDF only)
  buyerSelfie?: string // private deal-time photo (Admin & PDF only)
  sellerSelfieAt?: string
  buyerSelfieAt?: string
  paymentMethod?: 'bKash' | 'SSLCommerz'
  paymentRef?: string
  typingUser?: string | null
  typingAt?: number
  messages: ChatMessage[]
  buyerEvidence: EvidenceItem[]
  sellerEvidence: EvidenceItem[]
  buyerRating?: number
  buyerReviewComment?: string
  createdAt: string
  updatedAt: string
}

export type DisputeStatus = 'open' | 'investigating' | 'resolved'
export type DisputeResolution =
  | 'pending'
  | 'refund_buyer'
  | 'release_seller'
  | 'account_suspended'

export interface DisputeRecord {
  id: string
  roomId: string
  roomTitle: string
  category: DealCategory
  amount: number
  reason: string
  description: string
  buyerName: string
  sellerName: string
  buyerEvidence: EvidenceItem[]
  sellerEvidence: EvidenceItem[]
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
  faceLeftPreview?: string
  faceRightPreview?: string
  livenessChecks: string[]
  matchScore: number
  govApiStatus?: 'checking' | 'matched' | 'mismatch'
  govApiRef?: string
  govApiCheckedAt?: string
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
  category: 'escrow' | 'dispute' | 'verification' | 'room' | 'auth'
  timestamp: string
}
