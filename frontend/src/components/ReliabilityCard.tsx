import { Award, CalendarClock, CheckCircle2, ShieldAlert, Star } from 'lucide-react'
import type { UserProfile } from '../types'
import { VerifiedBadge } from './VerifiedBadge'

interface ReliabilityCardProps {
  profile: UserProfile
  compact?: boolean
}

export function ReliabilityCard({ profile, compact = false }: ReliabilityCardProps) {
  const rel = profile.reliability
  const totalTx = rel.successfulSales + rel.successfulPurchases
  const disputeRate = totalTx > 0 ? ((rel.disputeCount / totalTx) * 100).toFixed(1) : '0.0'
  const refundRate = totalTx > 0 ? ((rel.refundCount / totalTx) * 100).toFixed(1) : '0.0'
  const scoreTone =
    rel.score >= 90 ? 'var(--green-700)' : rel.score >= 70 ? 'var(--gold-600)' : 'var(--text-muted)'

  return (
    <div className={`card ${compact ? 'card-pad-sm' : 'card-pad'}`} style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: compact ? '0.92rem' : '1.05rem' }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile.name}
            </span>
            {profile.verificationStatus === 'verified' && <VerifiedBadge size={16} />}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {profile.city} · Joined {profile.joinedAt}
          </div>
        </div>

        <div className="rel-score-badge" style={{ borderColor: scoreTone }}>
          <strong style={{ color: scoreTone }}>{rel.score || '—'}</strong>
          <span>Score</span>
        </div>
      </div>

      {/* 5 Core Reliability Signals */}
      <div className="rel-metrics-grid">
        <div className="rel-metric">
          <span className="rel-metric-lbl">
            <CheckCircle2 size={12} color="var(--green-600)" /> Sold / Bought
          </span>
          <strong>
            {rel.successfulSales} sold · {rel.successfulPurchases} bought
          </strong>
        </div>
        <div className="rel-metric">
          <span className="rel-metric-lbl">
            <ShieldAlert size={12} color="var(--gold-600)" /> Dispute Rate
          </span>
          <strong>{disputeRate}% ({rel.disputeCount})</strong>
        </div>
        <div className="rel-metric">
          <span className="rel-metric-lbl">
            <Award size={12} color="var(--green-700)" /> Refund Rate
          </span>
          <strong>{refundRate}% ({rel.refundCount})</strong>
        </div>
        <div className="rel-metric">
          <span className="rel-metric-lbl">
            <Star size={12} color="#D97706" fill="#F59E0B" /> Verified Reviews
          </span>
          <strong>
            {rel.verifiedReviewsCount > 0 ? `${rel.avgRating}★ (${rel.verifiedReviewsCount})` : 'No reviews yet'}
          </strong>
        </div>
        <div className="rel-metric" style={{ gridColumn: '1 / -1' }}>
          <span className="rel-metric-lbl">
            <CalendarClock size={12} color="var(--green-700)" /> Account Age
          </span>
          <strong>{rel.accountAgeLabel}</strong>
        </div>
      </div>
    </div>
  )
}
