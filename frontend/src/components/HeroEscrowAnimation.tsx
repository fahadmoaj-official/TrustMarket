import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Lock,
  Package,
  Pause,
  Play,
  ShieldCheck,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { VerifiedBadge } from './VerifiedBadge'

interface FlowStep {
  id: number
  short: string
  title: string
  description: string
  packetLabel: string
  packetLeft: string
  progressWidth: string
  packetTone: 'green' | 'gold' | 'danger'
  buyerState: string
  hubState: string
  sellerState: string
}

const STEPS: FlowStep[] = [
  {
    id: 0,
    short: 'Pay',
    title: '1. Buyer Pays TrustMarket Escrow',
    description:
      'Verified Buyer pays ৳4,950 — money is NOT sent directly to the seller. TrustMarket locks it safely inside the protected vault.',
    packetLabel: '৳4,950 Locked',
    packetLeft: '28%',
    progressWidth: '30%',
    packetTone: 'green',
    buyerState: 'Paid Escrow',
    hubState: 'Holding ৳4,950',
    sellerState: 'Waiting',
  },
  {
    id: 1,
    short: 'Notify',
    title: '2. TrustMarket Notifies Verified Seller',
    description:
      'TrustMarket verifies payment lock and pushes an instant authenticated dispatch alert to the verified seller.',
    packetLabel: 'Dispatch Alert',
    packetLeft: '72%',
    progressWidth: '62%',
    packetTone: 'gold',
    buyerState: 'Protected',
    hubState: 'Alert Sent',
    sellerState: 'Notified!',
  },
  {
    id: 2,
    short: 'Ship',
    title: '3. Seller Ships the Product',
    description:
      'Seller packs the verified item and dispatches via tracked courier straight to the buyer with seal verification code.',
    packetLabel: 'Parcel In Transit',
    packetLeft: '46%',
    progressWidth: '78%',
    packetTone: 'green',
    buyerState: 'Tracking Parcel',
    hubState: 'Vault Locked',
    sellerState: 'Dispatched',
  },
  {
    id: 3,
    short: 'Inspect',
    title: '4. Buyer 48h Inspection Time Slot',
    description:
      'Once delivered, the buyer receives a dedicated 48-hour inspection slot to verify authenticity, condition, and match.',
    packetLabel: '48h Time Slot',
    packetLeft: '14%',
    progressWidth: '90%',
    packetTone: 'gold',
    buyerState: 'Inspecting (48h)',
    hubState: 'Awaiting Signal',
    sellerState: 'On Standby',
  },
  {
    id: 4,
    short: 'Settle',
    title: '5. Confirmed → Released (or Refunded)',
    description:
      'Buyer approves? Escrow releases instantly to Seller. Fraud or mismatch? Funds stay frozen for admin review & refund.',
    packetLabel: 'Decision Gate',
    packetLeft: '82%',
    progressWidth: '100%',
    packetTone: 'green',
    buyerState: 'Confirmed ✓',
    hubState: 'Auto-Settled',
    sellerState: '৳4,950 Paid!',
  },
]

export function HeroEscrowAnimation() {
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [outcomeMode, setOutcomeMode] = useState<'release' | 'refund'>('release')

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev + 1) % STEPS.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [playing])

  const step = STEPS[stepIndex]
  const isRefundOutcome = stepIndex === 4 && outcomeMode === 'refund'

  const packetLabel =
    stepIndex === 4
      ? isRefundOutcome
        ? 'Frozen · Refunded'
        : '৳4,950 Released'
      : step.packetLabel

  const packetTone = isRefundOutcome ? 'danger' : step.packetTone
  const packetLeft = isRefundOutcome ? '20%' : step.packetLeft

  const PacketIcon =
    stepIndex === 0
      ? Wallet
      : stepIndex === 1
        ? Bell
        : stepIndex === 2
          ? Package
          : stepIndex === 3
            ? Clock
            : isRefundOutcome
              ? AlertTriangle
              : CheckCircle2

  return (
    <div className="escrow-stage" aria-label="Live escrow transaction animation">
      <div className="escrow-stage-header">
        <span className="stage-live-pill">
          <span className="pulse-dot" />
          Automated Escrow Protection Flow
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause animation' : 'Play animation'}
          style={{ gap: 5, fontSize: '0.78rem' }}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? 'Auto' : 'Paused'}
        </button>
      </div>

      <div className="escrow-diagram">
        <div className="nodes-row">
          {/* Verified Buyer */}
          <div
            className={`actor-node ${
              isRefundOutcome
                ? 'active-danger'
                : stepIndex === 0 || stepIndex === 3
                  ? stepIndex === 3
                    ? 'active-gold'
                    : 'active'
                  : ''
            }`}
          >
            <div className="actor-avatar">
              <UserCheck size={22} />
              <span className="avatar-verified-pin">
                <VerifiedBadge size={18} variant="buyer" title="Verified Buyer" />
              </span>
            </div>
            <div className="actor-label">Verified Buyer</div>
            <div className="actor-role">NID + Face Liveness</div>
            <span
              className={`actor-status-chip ${
                isRefundOutcome
                  ? 'chip-danger'
                  : stepIndex === 3
                    ? 'chip-gold'
                    : stepIndex === 0 || stepIndex === 4
                      ? 'chip-green'
                      : ''
              }`}
            >
              {isRefundOutcome ? 'Refund Protected' : step.buyerState}
            </span>
          </div>

          {/* TrustMarket Escrow Vault */}
          <div
            className={`actor-node hub ${
              stepIndex === 0 || stepIndex === 1 || stepIndex === 4 ? 'active' : ''
            }`}
          >
            <div className="actor-avatar">
              {stepIndex === 4 && !isRefundOutcome ? (
                <ShieldCheck size={24} />
              ) : (
                <Lock size={22} />
              )}
            </div>
            <div className="actor-label">TrustMarket</div>
            <div className="actor-role">Central Escrow Shield</div>
            <span className="actor-status-chip">
              {isRefundOutcome ? 'Funds Frozen' : step.hubState}
            </span>
          </div>

          {/* Verified Seller */}
          <div
            className={`actor-node ${
              !isRefundOutcome && (stepIndex === 1 || stepIndex === 2 || stepIndex === 4)
                ? stepIndex === 1
                  ? 'active-gold'
                  : 'active'
                : isRefundOutcome
                  ? 'active-danger'
                  : ''
            }`}
          >
            <div className="actor-avatar" style={{ background: '#FFFBEB', borderColor: '#FDE68A', color: '#B45309' }}>
              <Store size={22} />
              <span className="avatar-verified-pin">
                <VerifiedBadge size={18} variant="seller" title="Verified Seller" />
              </span>
            </div>
            <div className="actor-label">Verified Seller</div>
            <div className="actor-role">Verified Shop</div>
            <span
              className={`actor-status-chip ${
                isRefundOutcome
                  ? 'chip-danger'
                  : stepIndex === 1
                    ? 'chip-gold'
                    : stepIndex === 2 || stepIndex === 4
                      ? 'chip-green'
                      : ''
              }`}
            >
              {isRefundOutcome ? 'Review Hold' : step.sellerState}
            </span>
          </div>
        </div>

        {/* Moving Packet Track */}
        <div className="flow-track-wrap">
          <div className="flow-track-line">
            <div
              className="flow-track-fill"
              style={{
                width: step.progressWidth,
                background: isRefundOutcome
                  ? 'var(--danger-600)'
                  : 'linear-gradient(90deg, var(--green-600), var(--gold-500))',
              }}
            />
          </div>
          <div
            className={`flow-packet ${
              packetTone === 'gold'
                ? 'packet-gold'
                : packetTone === 'danger'
                  ? 'packet-danger'
                  : ''
            }`}
            style={{ left: packetLeft }}
          >
            <PacketIcon size={13} />
            {packetLabel}
          </div>
        </div>

        {/* Dual Outcome Toggle */}
        <div className="flow-outcome-bar">
          <button
            type="button"
            className={`outcome-pill-btn ${
              !isRefundOutcome && stepIndex === 4 ? 'active-release' : ''
            }`}
            onClick={() => {
              setOutcomeMode('release')
              setStepIndex(4)
              setPlaying(false)
            }}
          >
            <CheckCircle2 size={14} />
            Approve → Release Payment
          </button>
          <button
            type="button"
            className={`outcome-pill-btn ${isRefundOutcome ? 'active-refund' : ''}`}
            onClick={() => {
              setOutcomeMode('refund')
              setStepIndex(4)
              setPlaying(false)
            }}
          >
            <AlertTriangle size={14} />
            Reject → Freeze &amp; Refund
          </button>
        </div>
      </div>

      {/* Active Step Narrative */}
      <div
        className={`escrow-narrative ${
          isRefundOutcome
            ? 'narrative-danger'
            : step.packetTone === 'gold'
              ? 'narrative-gold'
              : ''
        }`}
      >
        <div>
          <h4>
            {isRefundOutcome
              ? '5. Issue Reported → Escrow Frozen & Refunded'
              : step.title}
          </h4>
          <p>
            {isRefundOutcome
              ? 'Buyer submitted photo/video evidence inside the 48h slot. Payment stays locked until Admin resolves and refunds the buyer.'
              : step.description}
          </p>
        </div>
        <span className="mono" style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', flexShrink: 0 }}>
          {stepIndex + 1}/5
        </span>
      </div>

      {/* Interactive Stepper */}
      <div className="stage-steps" role="tablist" aria-label="Escrow flow steps">
        {STEPS.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === stepIndex}
            className={`stage-step-btn ${idx === stepIndex ? 'active' : ''}`}
            onClick={() => {
              setStepIndex(idx)
              setPlaying(false)
            }}
          >
            <div className="step-bar">
              {idx < stepIndex && <div className="step-bar-fill" style={{ width: '100%' }} />}
              {idx === stepIndex && (
                <div
                  key={`${stepIndex}-${playing}`}
                  className={`step-bar-fill ${playing ? 'animating' : ''}`}
                  style={playing ? undefined : { width: '100%' }}
                />
              )}
            </div>
            <span>{s.short}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
