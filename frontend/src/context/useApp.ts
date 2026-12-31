import { createContext, useContext } from 'react'
import type { Lang } from '../data/i18n'
import type {
  AuditLog,
  DealCategory,
  DealRoom,
  DisputeRecord,
  DisputeResolution,
  EvidenceItem,
  NavRoute,
  NotificationItem,
  ProposalField,
  UserProfile,
  VerificationSubmission,
} from '../types'

export interface AppState {
  isAuthenticated: boolean
  user: UserProfile
  accounts: UserProfile[]
  rooms: DealRoom[]
  activeRoomId: string | null
  disputes: DisputeRecord[]
  verifications: VerificationSubmission[]
  notifications: NotificationItem[]
  auditLogs: AuditLog[]
  lang: Lang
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
  faceLeftPreview?: string
  faceRightPreview?: string
  livenessChecks: string[]
}

export interface CreateRoomPayload {
  category: DealCategory
  title: string
  price: number
  deliveryWindow: string
  durationDays: number
  proposalFields: ProposalField[]
  checklistLabels: string[]
  sellerSelfie?: string
}

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface AppContextValue extends AppState {
  route: NavRoute
  setLang: (lang: Lang) => void
  navigate: (route: NavRoute) => void
  canAccessRoom: (room: DealRoom) => boolean
  openRoom: (roomId: string) => { ok: boolean; error?: string }
  joinRoomByCode: (code: string) => { ok: boolean; error?: string }
  toast: string | null
  showToast: (msg: string, type?: ToastType) => void
  login: (email: string, password: string) => { ok: boolean; error?: string }
  registerAccount: (payload: {
    name: string
    email: string
    phone: string
    city: string
    password: string
  }) => { ok: boolean; error?: string }
  logout: () => void
  submitIdentityVerification: (payload: SubmitIdentityPayload) => string
  runGovApiCheck: (verificationId: string) => void
  approveVerification: (id: string) => void
  rejectVerification: (id: string, note: string) => void
  issueStrike: (userId: string, reason: string) => void
  freezeAccountPermanent: (userId: string) => void
  unfreezeAccount: (userId: string, resetStrikes?: boolean) => void
  sendRoomInvite: (roomId: string, targetUserId: string) => { ok: boolean; error?: string }
  markNotificationRead: (notifId: string) => void
  createDealRoom: (payload: CreateRoomPayload, openAfter?: boolean) => DealRoom | null
  saveBuyerEntrySelfie: (roomId: string, selfieDataUrl: string) => void
  acceptAndLockProposal: (roomId: string) => void
  fundEscrow: (roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => void
  submitDeliveryProof: (roomId: string, note: string, fileName: string, previewUrl?: string) => void
  revealDelivery: (roomId: string) => void
  autoCloseExpiredRoom: (roomId: string) => void
  fastForwardInspectionExpiry: (roomId: string) => void
  toggleChecklistItem: (roomId: string, itemId: string) => void
  confirmAndRelease: (roomId: string, rating: number, comment: string) => void
  sendRoomMessage: (roomId: string, text: string, attachment?: { name: string; preview?: string }) => void
  signalTyping: (roomId: string) => void
  submitRoomDispute: (payload: {
    roomId: string
    reason: string
    description: string
    evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
  }) => { ok: boolean; error?: string }
  addDisputeEvidence: (disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => void
  resolveDispute: (id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => void
  resetDemoState: () => void
  pendingVerificationCount: number
  openDisputeCount: number
  activeUserCount: number
  unreadNotificationsCount: number
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
