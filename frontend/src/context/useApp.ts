import { createContext, useContext } from 'react'
import type {
  AuditLog,
  DealCategory,
  DealRoom,
  DisputeRecord,
  DisputeResolution,
  EvidenceItem,
  NavRoute,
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

export interface CreateRoomPayload {
  category: DealCategory
  title: string
  price: number
  deliveryWindow: string
  proposalFields: ProposalField[]
  checklistLabels: string[]
}

export interface AppContextValue extends AppState {
  route: NavRoute
  navigate: (route: NavRoute) => void
  openRoom: (roomId: string) => void
  joinRoomByCode: (code: string) => { ok: boolean; error?: string }
  toast: string | null
  showToast: (msg: string) => void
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
  approveVerification: (id: string) => void
  rejectVerification: (id: string, note: string) => void
  toggleSuspendAccount: (userId: string) => void
  createDealRoom: (payload: CreateRoomPayload) => DealRoom | null
  acceptAndLockProposal: (roomId: string) => void
  fundEscrow: (roomId: string) => void
  submitDeliveryProof: (roomId: string, note: string, fileName: string) => void
  toggleChecklistItem: (roomId: string, itemId: string) => void
  confirmAndRelease: (roomId: string, rating: number, comment: string) => void
  sendRoomMessage: (roomId: string, text: string) => void
  submitRoomDispute: (payload: {
    roomId: string
    reason: string
    description: string
    evidence: Omit<EvidenceItem, 'id' | 'timestamp'>[]
  }) => void
  addDisputeEvidence: (
    disputeId: string,
    evidence: Omit<EvidenceItem, 'id' | 'timestamp'>,
  ) => void
  resolveDispute: (
    id: string,
    resolution: Exclude<DisputeResolution, 'pending'>,
    adminNote: string,
  ) => void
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
