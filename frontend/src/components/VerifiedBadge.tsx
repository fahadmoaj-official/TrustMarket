import type { VerificationStatus } from '../types'

interface VerifiedBadgeProps {
  size?: number
  variant?: 'buyer' | 'seller'
  title?: string
}

/**
 * Custom signature TrustMark Verified Badge icon.
 * Emerald shield-seal with checkmark; Verified Sellers include a subtle gold ring accent.
 */
export function VerifiedBadge({
  size = 18,
  variant = 'buyer',
  title = 'TrustMarket Verified Identity',
}: VerifiedBadgeProps) {
  const gradId = `tm-badge-${variant}-${size}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label={title}
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      {/* Rosette shield */}
      <path
        d="M12 2L14.5 3.6L17.4 3.4L18.8 6L21.3 7.5L21 10.4L22.5 13L20.6 15.3L20.5 18.2L17.8 19.3L16 21.7L13.1 21L12 21.8L10.9 21L8 21.7L6.2 19.3L3.5 18.2L3.4 15.3L1.5 13L3 10.4L2.7 7.5L5.2 6L6.6 3.4L9.5 3.6L12 2Z"
        fill={`url(#${gradId})`}
        stroke={variant === 'seller' ? '#F59E0B' : '#FFFFFF'}
        strokeWidth={variant === 'seller' ? '1.35' : '1.1'}
      />
      <path
        d="M8.1 12.2L10.7 14.8L16 9.5"
        stroke="#FFFFFF"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function StatusPill({ status }: { status: VerificationStatus }) {
  if (status === 'verified') {
    return (
      <span className="pill pill-green">
        <VerifiedBadge size={14} />
        Verified Account
      </span>
    )
  }
  if (status === 'pending') {
    return <span className="pill pill-gold">Pending Review (24–48h)</span>
  }
  if (status === 'rejected') {
    return <span className="pill pill-danger">Verification Rejected</span>
  }
  if (status === 'suspended') {
    return <span className="pill pill-danger">Suspended</span>
  }
  return <span className="pill pill-neutral">Unverified · Browse Only</span>
}
