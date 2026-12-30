import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileKey2,
  LayoutDashboard,
  Package,
  Scale,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'

type AdminSection =
  | 'overview'
  | 'users'
  | 'verifications'
  | 'disputes'
  | 'orders'
  | 'audit'

const WEEKLY_VOLUME = [
  { day: 'Mon', val: 42 },
  { day: 'Tue', val: 65 },
  { day: 'Wed', val: 58 },
  { day: 'Thu', val: 84 },
  { day: 'Fri', val: 76 },
  { day: 'Sat', val: 95 },
  { day: 'Sun', val: 88 },
]

export function AdminDashboard() {
  const {
    user,
    accounts,
    verifications,
    disputes,
    orders,
    auditLogs,
    approveVerification,
    rejectVerification,
    toggleSuspendAccount,
    resolveDispute,
    pendingVerificationCount,
    openDisputeCount,
    activeUserCount,
    resetDemoState,
  } = useApp()

  const [section, setSection] = useState<AdminSection>('overview')
  const [userSearch, setUserSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'buyer' | 'seller' | 'client' | 'admin'>('all')

  const totalEscrow = orders.reduce((acc, o) => acc + o.totalAmount, 0)
  const verifiedUsers = accounts.filter((a) => a.verificationStatus === 'verified').length

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    return accounts.filter((a) => {
      const rOk = roleFilter === 'all' || a.role === roleFilter
      const qOk =
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q)
      return rOk && qOk
    })
  }, [accounts, userSearch, roleFilter])

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'users', label: 'Active Users', icon: <Users size={17} />, badge: activeUserCount },
    { id: 'verifications', label: 'KYC Queue', icon: <UserCheck size={17} />, badge: pendingVerificationCount },
    { id: 'disputes', label: 'Fraud & Disputes', icon: <Scale size={17} />, badge: openDisputeCount },
    { id: 'orders', label: 'Escrow Orders', icon: <Package size={17} /> },
    { id: 'audit', label: 'Audit & Analytics', icon: <Activity size={17} /> },
  ]

  return (
    <DashboardShell
      title="Admin Control Panel"
      roleLabel="Platform Owner · Admin"
      roleTone="admin"
      items={navItems}
      activeId={section}
      onSelect={(id) => setSection(id as AdminSection)}
    >
      {/* Top Heading */}
      <div className="dash-head">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> Owner Oversight · {user.email}
          </span>
          <h1 style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={resetDemoState}>
          Reset Demo Data
        </button>
      </div>

      {/* OVERVIEW */}
      {section === 'overview' && (
        <div style={{ display: 'grid', gap: 22 }}>
          <div className="grid-4">
            <div className="card card-pad">
              <div className="kpi-label">Active Users Online</div>
              <div className="kpi-val" style={{ color: 'var(--green-700)' }}>{activeUserCount}</div>
              <span className="kpi-sub">of {accounts.length} registered accounts</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Pending Verifications</div>
              <div className="kpi-val" style={{ color: 'var(--gold-600)' }}>{pendingVerificationCount}</div>
              <span className="kpi-sub">24–48h SLA queue</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Open Fraud Disputes</div>
              <div className="kpi-val" style={{ color: openDisputeCount ? 'var(--danger-600)' : 'var(--green-700)' }}>
                {openDisputeCount}
              </div>
              <span className="kpi-sub">Escrow funds protected</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Escrow Volume</div>
              <div className="kpi-val" style={{ color: 'var(--green-950)' }}>{formatBDT(totalEscrow)}</div>
              <span className="kpi-sub">{verifiedUsers} verified identities</span>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 20 }}>
            <div className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontSize: '1.08rem' }}>Live Active Accounts</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSection('users')}>
                  Manage All →
                </button>
              </div>
              <div style={{ display: 'grid', gap: 8 }}>
                {accounts.filter((a) => a.onlineNow).slice(0, 5).map((acc) => (
                  <div key={acc.id} className="mini-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="online-dot" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                          {acc.name}
                          {acc.verificationStatus === 'verified' && (
                            <VerifiedBadge size={13} variant={acc.sellerStatus === 'verified' ? 'seller' : 'buyer'} />
                          )}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {acc.role.toUpperCase()} · {acc.city}
                        </div>
                      </div>
                    </div>
                    <span className="pill pill-green" style={{ fontSize: '0.68rem' }}>Active</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card card-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontSize: '1.08rem' }}>Pending Action Alerts</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSection('verifications')}>
                  Open Queue →
                </button>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>
                {verifications.filter((v) => v.status === 'pending').map((v) => (
                  <div key={v.id} className="mini-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{v.userName}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {v.requestType === 'seller_shop' ? `Seller Shop: ${v.shopName}` : 'NID + Live Face KYC'} · {v.matchScore}% match
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => approveVerification(v.id)}
                    >
                      Approve
                    </button>
                  </div>
                ))}
                {pendingVerificationCount === 0 && (
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', padding: '14px 0' }}>
                    All KYC verification requests are cleared!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE USERS & PROFILES */}
      {section === 'users' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                className="input"
                style={{ paddingLeft: 36 }}
                placeholder="Search user name, email, or city..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 160 }}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            >
              <option value="all">All Roles ({accounts.length})</option>
              <option value="admin">Admin</option>
              <option value="seller">Sellers</option>
              <option value="buyer">Buyers</option>
              <option value="client">Clients</option>
            </select>
          </div>

          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User Profile</th>
                  <th>Role</th>
                  <th>Verification</th>
                  <th>Activity</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((acc) => (
                  <tr key={acc.id}>
                    <td>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {acc.name}
                        {acc.verificationStatus === 'verified' && (
                          <VerifiedBadge size={14} variant={acc.sellerStatus === 'verified' ? 'seller' : 'buyer'} />
                        )}
                      </div>
                      <div className="mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                        {acc.email} · {acc.city}
                      </div>
                    </td>
                    <td>
                      <span className={`pill ${acc.role === 'admin' ? 'pill-green' : acc.role === 'seller' ? 'pill-gold' : 'pill-neutral'}`}>
                        {acc.role.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${acc.verificationStatus === 'verified' ? 'pill-green' : acc.verificationStatus === 'pending' ? 'pill-gold' : 'pill-neutral'}`}>
                        {acc.verificationStatus}
                      </span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem' }}>
                        <span className={acc.onlineNow ? 'online-dot' : 'offline-dot'} />
                        {acc.lastActive}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${acc.accountState === 'suspended' ? 'pill-danger' : 'pill-green'}`}>
                        {acc.accountState === 'suspended' ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {acc.role !== 'admin' ? (
                        <button
                          type="button"
                          className={`btn btn-sm ${acc.accountState === 'suspended' ? 'btn-primary' : 'btn-danger'}`}
                          onClick={() => toggleSuspendAccount(acc.id)}
                        >
                          {acc.accountState === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Owner</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* KYC QUEUE */}
      {section === 'verifications' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {verifications.map((ver) => (
            <div key={ver.id} className="card card-pad" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1.06rem' }}>{ver.userName}</strong>
                    <span className={`pill ${ver.requestType === 'seller_shop' ? 'pill-gold' : 'pill-green'}`}>
                      {ver.requestType === 'seller_shop' ? <><Store size={12} /> Seller Shop</> : <><UserCheck size={12} /> NID + Liveness</>}
                    </span>
                    <span className={`pill ${ver.status === 'approved' ? 'pill-green' : ver.status === 'rejected' ? 'pill-danger' : 'pill-gold'}`}>
                      {ver.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {ver.id} · NID: {ver.nidNumber} · {ver.city} · {ver.submittedAt}
                  </div>
                  {ver.shopName && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--gold-700)', fontWeight: 600, marginTop: 4 }}>
                      Shop: {ver.shopName} ({ver.shopCategory})
                      {ver.tradeLicense ? ` · License: ${ver.tradeLicense}` : ''}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Biometric Match</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, color: 'var(--green-700)' }}>
                    {ver.matchScore}%
                  </div>
                </div>
              </div>

              {(ver.nidFrontPreview || ver.selfiePreview) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {ver.nidFrontPreview && <img src={ver.nidFrontPreview} alt="NID front" style={{ width: 136, height: 84, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />}
                  {ver.nidBackPreview && <img src={ver.nidBackPreview} alt="NID back" style={{ width: 136, height: 84, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />}
                  {ver.selfiePreview && <img src={ver.selfiePreview} alt="Selfie" style={{ width: 136, height: 84, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--border)' }} />}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {ver.livenessChecks.map((c) => (
                    <span key={c} className="pill pill-green" style={{ fontSize: '0.7rem' }}>
                      <CheckCircle2 size={12} /> {c}
                    </span>
                  ))}
                </div>
                {ver.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => rejectVerification(ver.id, 'Unclear capture — please resubmit.')}>
                      <XCircle size={15} /> Reject
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => approveVerification(ver.id)}>
                      <CheckCircle2 size={15} /> Approve Badge
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DISPUTES */}
      {section === 'disputes' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {disputes.map((dsp) => (
            <div key={dsp.id} className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {dsp.id} · {dsp.orderId} · {dsp.transactionId}
                  </div>
                  <h3 style={{ fontSize: '1.05rem', marginTop: 2 }}>{dsp.productTitle}</h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    <strong>{dsp.reason}</strong> — {dsp.description}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="price">{formatBDT(dsp.amount)}</div>
                  <span className={`pill ${dsp.status === 'resolved' ? 'pill-green' : 'pill-danger'}`}>
                    {dsp.status === 'resolved' ? dsp.resolution.replace('_', ' ') : 'Escrow Frozen'}
                  </span>
                </div>
              </div>
              {dsp.status !== 'resolved' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => resolveDispute(dsp.id, 'refund_buyer', 'Verified claim. Refund issued from escrow.')}>
                    <CheckCircle2 size={15} /> Refund Buyer
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => resolveDispute(dsp.id, 'release_seller', 'Seller fulfillment verified. Released.')}>
                    Release Seller
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => resolveDispute(dsp.id, 'account_suspended', 'Violation confirmed. Account suspended & refunded.')}>
                    <Ban size={15} /> Suspend &amp; Refund
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '0.82rem', color: 'var(--green-800)' }}>
                  <AlertTriangle size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  {dsp.adminNote}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ORDERS MONITOR */}
      {section === 'orders' && (
        <div className="card card-pad table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order / TXN</th>
                <th>Product</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="mono" style={{ fontSize: '0.76rem' }}>
                    <strong>{o.id}</strong><br />{o.transactionId}
                  </td>
                  <td>{o.productTitle}</td>
                  <td>{o.buyerName}</td>
                  <td>{o.sellerName}</td>
                  <td><strong>{formatBDT(o.totalAmount)}</strong></td>
                  <td><span className={`pill ${o.status === 'completed' ? 'pill-green' : o.status === 'disputed' ? 'pill-danger' : 'pill-gold'}`}>{o.status.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* AUDIT & ANALYTICS */}
      {section === 'audit' && (
        <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
          <div className="card card-pad">
            <h2 style={{ fontSize: '1.1rem', marginBottom: 4 }}>Weekly Protected Escrow Volume</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Verified buyer-to-seller escrow volume trend (in ৳ thousands).
            </p>
            <svg viewBox="0 0 380 180" style={{ width: '100%', height: 'auto' }}>
              {[30, 70, 110, 150].map((y) => (
                <line key={y} x1="20" y1={y} x2="365" y2={y} stroke="#E2EAE6" strokeDasharray="4 4" />
              ))}
              {WEEKLY_VOLUME.map((bar, i) => {
                const h = bar.val * 1.25
                const x = 32 + i * 48
                const y = 152 - h
                return (
                  <g key={bar.day}>
                    <rect x={x} y={y} width="28" height={h} rx="7" fill={i === 5 ? '#D97706' : '#059669'} />
                    <text x={x + 14} y="170" textAnchor="middle" fontSize="11" fill="#4E635B" fontWeight="600">{bar.day}</text>
                    <text x={x + 14} y={y - 6} textAnchor="middle" fontSize="10" fill="#064E3B" fontWeight="700">{bar.val}k</text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileKey2 size={18} color="var(--green-700)" />
              <h2 style={{ fontSize: '1.1rem' }}>Immutable Security Trail</h2>
            </div>
            <div style={{ display: 'grid', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
              {auditLogs.map((log) => (
                <div key={log.id} className="mini-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: '0.82rem' }}>{log.actor}</strong>
                    <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.target}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.action}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.timestamp}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}
