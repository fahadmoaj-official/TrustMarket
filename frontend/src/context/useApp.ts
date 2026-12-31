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

export interface ActionResult {
  ok: boolean
  error?: string
  requiresEmailVerification?: boolean
  emailSent?: boolean
  emailError?: string
}

export interface AppContextValue extends AppState {
  route: NavRoute
  dataLoading: boolean
  apiBusy: boolean
  refreshFromServer: (skipAuthCheck?: boolean) => Promise<void>
  setLang: (lang: Lang) => void
  navigate: (route: NavRoute) => void
  canAccessRoom: (room: DealRoom) => boolean
  openRoom: (roomId: string) => Promise<{ ok: boolean; error?: string }>
  joinRoomByCode: (code: string) => Promise<{ ok: boolean; error?: string }>
  toast: string | null
  showToast: (msg: string, type?: ToastType) => void
  login: (email: string, password: string) => Promise<ActionResult>
  registerAccount: (payload: {
    name: string
    email: string
    phone: string
    city: string
    password: string
  }) => Promise<ActionResult>
  verifyEmailOtp: (email: string, otp: string) => Promise<ActionResult>
  logout: () => Promise<void>
  submitIdentityVerification: (payload: SubmitIdentityPayload) => Promise<string | null>
  runGovApiCheck: (verificationId: string) => Promise<void>
  approveVerification: (id: string) => Promise<void>
  rejectVerification: (id: string, note: string) => Promise<void>
  issueStrike: (userId: string, reason: string) => Promise<void>
  freezeAccountPermanent: (userId: string) => Promise<void>
  unfreezeAccount: (userId: string, resetStrikes?: boolean) => Promise<void>
  sendRoomInvite: (roomId: string, targetUserId: string) => Promise<{ ok: boolean; error?: string }>
  markNotificationRead: (notifId: string) => Promise<void>
  createDealRoom: (payload: CreateRoomPayload, openAfter?: boolean) => Promise<DealRoom | null>
  saveBuyerEntrySelfie: (roomId: string, selfieDataUrl: string) => Promise<void>
  acceptAndLockProposal: (roomId: string) => Promise<void>
  fundEscrow: (roomId: string, method: 'bKash' | 'SSLCommerz', paymentRef: string) => Promise<void>
  submitDeliveryProof: (roomId: string, note: string, fileName: string, previewUrl?: string) => Promise<void>
  revealDelivery: (roomId: string) => Promise<void>
  autoCloseExpiredRoom: (roomId: string) => Promise<void>
  fastForwardInspectionExpiry: (roomId: string) => Promise<void>
  toggleChecklistItem: (roomId: string, itemId: string) => Promise<void>
  confirmAndRelease: (roomId: string, rating: number, comment: string) => Promise<void>
  sendRoomMessage: (roomId: string, text: string, attachment?: { name: string; preview?: string }) => Promise<void>
  signalTyping: (roomId: string) => void
  submitRoomDispute: (payload: {
    roomId: string
    reason: string
    description: string
    evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
  }) => Promise<{ ok: boolean; error?: string }>
  addDisputeEvidence: (disputeId: string, evidence: Omit<EvidenceItem, 'id' | 'timestamp'>) => Promise<void>
  resolveDispute: (id: string, resolution: Exclude<DisputeResolution, 'pending'>, adminNote: string) => Promise<void>
  resetDemoState: () => Promise<void>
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
