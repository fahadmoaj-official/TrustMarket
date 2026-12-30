import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileKey2,
  Scale,
  ShieldCheck,
  Store,
  UserCheck,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'

type AdminTab = 'verifications' | 'disputes' | 'audit'

const WEEKLY_VOLUME = [
  { day: 'Mon', val: 42 },
  { day: 'Tue', val: 65 },
  { day: 'Wed', val: 58 },
  { day: 'Thu', val: 84 },
  { day: 'Fri', val: 76 },
  { day: 'Sat', val: 95 },
  { day: 'Sun', val: 88 },
]

export function AdminPage() {
  const {
    verifications,
    disputes,
    orders,
    auditLogs,
    approveVerification,
    rejectVerification,
    resolveDispute,
    pendingVerificationCount,
    openDisputeCount,
  } = useApp()

  const [tab, setTab] = useState<AdminTab>('verifications')
  const totalEscrow = orders.reduce((acc, o) => acc + o.totalAmount, 0)

  return (
    <section className="section" style={{ paddingTop: 42 }}>
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <span className="eyebrow">
              <ShieldCheck size={14} /> Restricted Admin Oversight Console
            </span>
            <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginBottom: 6 }}>
              TrustMarket Admin Dashboard
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Approve live NID/liveness requests, investigate fraud reports, release or refund escrow, and inspect audit logs.
            </p>
          </div>
          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${tab === 'verifications' ? 'active' : ''}`}
              onClick={() => setTab('verifications')}
            >
              <UserCheck size={15} /> Verifications ({pendingVerificationCount})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'disputes' ? 'active' : ''}`}
              onClick={() => setTab('disputes')}
            >
              <Scale size={15} /> Disputes ({openDisputeCount})
            </button>
            <button
              type="button"
              className={`tab-btn ${tab === 'audit' ? 'active' : ''}`}
              onClick={() => setTab('audit')}
            >
              <Activity size={15} /> Audit &amp; Analytics
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid-4" style={{ marginBottom: 24 }}>
          <div className="card card-pad">
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Pending KYC Queue</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--gold-600)', margin: '4px 0' }}>
              {pendingVerificationCount}
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Target SLA: 24–48 hours</span>
          </div>
          <div className="card card-pad">
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Escrow Volume Tracked</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--green-800)', margin: '4px 0' }}>
              {formatBDT(totalEscrow)}
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>{orders.length} active &amp; settled orders</span>
          </div>
          <div className="card card-pad">
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Open Fraud Disputes</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 800, color: openDisputeCount > 0 ? 'var(--danger-600)' : 'var(--green-700)', margin: '4px 0' }}>
              {openDisputeCount}
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Evidence-backed review</span>
          </div>
          <div className="card card-pad">
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Audit Log Events</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', fontWeight: 800, color: 'var(--green-950)', margin: '4px 0' }}>
              {auditLogs.length}
            </div>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>AES-256 encrypted trail</span>
          </div>
        </div>

        {/* TAB 1: Verification Queue */}
        {tab === 'verifications' && (
          <div style={{ display: 'grid', gap: 16 }}>
            {verifications.map((ver) => (
              <div key={ver.id} className="card card-pad" style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '1.08rem' }}>{ver.userName}</strong>
                      <span className={`pill ${ver.requestType === 'seller_shop' ? 'pill-gold' : 'pill-green'}`}>
                        {ver.requestType === 'seller_shop' ? (
                          <>
                            <Store size={12} /> Seller Shop Request
                          </>
                        ) : (
                          <>
                            <UserCheck size={12} /> Identity + Liveness KYC
                          </>
                        )}
                      </span>
                      <span
                        className={`pill ${
                          ver.status === 'approved'
                            ? 'pill-green'
                            : ver.status === 'rejected'
                              ? 'pill-danger'
                              : 'pill-gold'
                        }`}
                      >
                        {ver.status === 'approved' && <VerifiedBadge size={12} />}
                        {ver.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                      {ver.id} · NID: {ver.nidNumber} · {ver.city} · Submitted {ver.submittedAt}
                    </div>
                    {ver.shopName && (
                      <div style={{ fontSize: '0.84rem', color: 'var(--gold-700)', fontWeight: 600, marginTop: 4 }}>
                        Storefront: {ver.shopName} ({ver.shopCategory})
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Face Match Score</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: 'var(--green-700)' }}>
                      {ver.matchScore}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{ver.slaHours}</div>
                  </div>
                </div>

                {/* Captured Preview Thumbnails if present */}
                {(ver.nidFrontPreview || ver.selfiePreview) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    {ver.nidFrontPreview && (
                      <img src={ver.nidFrontPreview} alt="NID Front preview" style={{ width: 140, height: 88, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                    )}
                    {ver.nidBackPreview && (
                      <img src={ver.nidBackPreview} alt="NID Back preview" style={{ width: 140, height: 88, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                    )}
                    {ver.selfiePreview && (
                      <img src={ver.selfiePreview} alt="Live selfie preview" style={{ width: 140, height: 88, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {ver.livenessChecks.map((check) => (
                      <span key={check} className="pill pill-green" style={{ fontSize: '0.7rem' }}>
                        <CheckCircle2 size={12} /> {check}
                      </span>
                    ))}
                  </div>

                  {ver.status === 'pending' && (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => rejectVerification(ver.id, 'Blurry capture — please retake with live camera.')}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => approveVerification(ver.id)}
                      >
                        <CheckCircle2 size={15} /> Approve &amp; Grant Badge
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: Fraud & Dispute Resolution */}
        {tab === 'disputes' && (
          <div style={{ display: 'grid', gap: 16 }}>
            {disputes.map((dsp) => (
              <div key={dsp.id} className="card card-pad" style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {dsp.id} · {dsp.orderId} · {dsp.transactionId}
                    </div>
                    <h3 style={{ fontSize: '1.08rem', marginTop: 2 }}>{dsp.productTitle}</h3>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      <strong>{dsp.reason}:</strong> {dsp.description}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price">{formatBDT(dsp.amount)}</div>
                    <span className={`pill ${dsp.status === 'resolved' ? 'pill-green' : 'pill-danger'}`}>
                      {dsp.status === 'resolved' ? dsp.resolution.replace('_', ' ') : 'Escrow Frozen'}
                    </span>
                  </div>
                </div>

                {dsp.status !== 'resolved' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        resolveDispute(dsp.id, 'refund_buyer', 'Evidence verified. Full refund returned to buyer from escrow.')
                      }
                    >
                      <CheckCircle2 size={15} /> Refund Buyer
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        resolveDispute(dsp.id, 'release_seller', 'Seller fulfillment verified. Escrow released to seller.')
                      }
                    >
                      Release to Seller
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() =>
                        resolveDispute(dsp.id, 'account_suspended', 'Confirmed policy violation. Account suspended & buyer refunded.')
                      }
                    >
                      <Ban size={15} /> Suspend Account &amp; Refund
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.82rem', color: 'var(--green-800)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                    <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {dsp.adminNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: Audit Logs & Inline SVG Analytics */}
        {tab === 'audit' && (
          <div className="grid-2" style={{ alignItems: 'start', gap: 22 }}>
            <div className="card card-pad">
              <h2 style={{ fontSize: '1.15rem', marginBottom: 4 }}>Weekly Protected Escrow Volume</h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 18 }}>
                Relative daily escrow transaction index across verified sellers (Dec 2026).
              </p>
              <svg viewBox="0 0 380 180" style={{ width: '100%', height: 'auto' }} role="img" aria-label="Weekly protected escrow volume chart">
                {[30, 70, 110, 150].map((y) => (
                  <line key={y} x1="20" y1={y} x2="365" y2={y} stroke="#E2EAE6" strokeDasharray="4 4" />
                ))}
                {WEEKLY_VOLUME.map((bar, i) => {
                  const h = bar.val * 1.25
                  const x = 32 + i * 48
                  const y = 152 - h
                  return (
                    <g key={bar.day}>
                      <rect
                        x={x}
                        y={y}
                        width="28"
                        height={h}
                        rx="7"
                        fill={i === 5 ? '#D97706' : '#059669'}
                      />
                      <text x={x + 14} y="170" textAnchor="middle" fontSize="11" fill="#4E635B" fontWeight="600">
                        {bar.day}
                      </text>
                      <text x={x + 14} y={y - 6} textAnchor="middle" fontSize="10" fill="#064E3B" fontWeight="700">
                        {bar.val}k
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileKey2 size={18} color="var(--green-700)" />
                <h2 style={{ fontSize: '1.15rem' }}>Immutable Security &amp; Audit Trail</h2>
              </div>
              <div style={{ display: 'grid', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-soft)',
                      border: '1px solid var(--border)',
                      fontSize: '0.82rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                      <strong style={{ color: 'var(--green-950)' }}>{log.actor}</strong>
                      <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {log.target}
                      </span>
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>{log.action}</div>
                    <div style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {log.timestamp}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
