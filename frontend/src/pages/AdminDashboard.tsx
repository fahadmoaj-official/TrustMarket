import {
  Activity,
  Ban,
  CheckCircle2,
  FileKey2,
  LayoutDashboard,
  Lock,
  Scale,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'

type AdminSection = 'overview' | 'users' | 'rooms' | 'verifications' | 'disputes' | 'audit'

export function AdminDashboard() {
  const {
    user,
    accounts,
    rooms,
    verifications,
    disputes,
    auditLogs,
    openRoom,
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

  const totalEscrow = rooms.reduce((acc, r) => acc + r.price, 0)
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q),
    )
  }, [accounts, userSearch])

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'users', label: 'Users & Scores', icon: <Users size={17} />, badge: activeUserCount },
    { id: 'rooms', label: 'Deal Rooms', icon: <Lock size={17} />, badge: rooms.length },
    { id: 'verifications', label: 'KYC Queue', icon: <UserCheck size={17} />, badge: pendingVerificationCount },
    { id: 'disputes', label: 'Disputes', icon: <Scale size={17} />, badge: openDisputeCount },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={17} /> },
  ]

  return (
    <DashboardShell
      title="Admin Oversight"
      roleLabel="Platform Owner"
      roleTone="admin"
      items={navItems}
      activeId={section}
      onSelect={(id) => setSection(id as AdminSection)}
    >
      <div className="dash-head">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={14} /> Owner Console · {user.email}
          </span>
          <h1 style={{ fontSize: 'clamp(1.45rem, 2.4vw, 1.95rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={resetDemoState}>
          Reset Demo Data
        </button>
      </div>

      {section === 'overview' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="grid-4">
            <div className="card card-pad">
              <div className="kpi-label">Active Users Online</div>
              <div className="kpi-val" style={{ color: 'var(--green-700)' }}>{activeUserCount}</div>
              <span className="kpi-sub">of {accounts.length} total accounts</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Deal Rooms</div>
              <div className="kpi-val" style={{ color: 'var(--green-950)' }}>{rooms.length}</div>
              <span className="kpi-sub">{formatBDT(totalEscrow)} tracked value</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Pending KYC</div>
              <div className="kpi-val" style={{ color: 'var(--gold-600)' }}>{pendingVerificationCount}</div>
              <span className="kpi-sub">24–48h SLA</span>
            </div>
            <div className="card card-pad">
              <div className="kpi-label">Open Disputes</div>
              <div className="kpi-val" style={{ color: openDisputeCount ? 'var(--danger-600)' : 'var(--green-700)' }}>
                {openDisputeCount}
              </div>
              <span className="kpi-sub">Evidence-based review</span>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 18 }}>
            <div className="card card-pad">
              <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Active Rooms</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {rooms.slice(0, 4).map((r) => (
                  <div key={r.id} className="mini-row" style={{ cursor: 'pointer' }} onClick={() => openRoom(r.id)}>
                    <div>
                      <strong className="mono" style={{ fontSize: '0.8rem', color: 'var(--green-800)' }}>{r.id}</strong>
                      <div style={{ fontSize: '0.83rem' }}>{r.title}</div>
                    </div>
                    <span className="pill pill-green" style={{ fontSize: '0.68rem' }}>{r.status.replace('_', ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card card-pad">
              <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Pending KYC Queue</h2>
              <div style={{ display: 'grid', gap: 8 }}>
                {verifications.filter((v) => v.status === 'pending').map((v) => (
                  <div key={v.id} className="mini-row">
                    <div>
                      <strong>{v.userName}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        Match score: {v.matchScore}% · {v.city}
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => approveVerification(v.id)}>
                      Approve
                    </button>
                  </div>
                ))}
                {pendingVerificationCount === 0 && (
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Queue clear.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'users' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search user name or email..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Reliability</th>
                  <th>Sold / Bought</th>
                  <th>Disputes</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((acc) => (
                  <tr key={acc.id}>
                    <td>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                        {acc.name}
                        {acc.verificationStatus === 'verified' && <VerifiedBadge size={14} />}
                      </div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {acc.email} · {acc.role.toUpperCase()}
                      </div>
                    </td>
                    <td><strong>{acc.reliability.score || '—'}</strong> / 100</td>
                    <td>{acc.reliability.successfulSales} / {acc.reliability.successfulPurchases}</td>
                    <td>{acc.reliability.disputeCount}</td>
                    <td>
                      <span className={`pill ${acc.accountState === 'suspended' ? 'pill-danger' : 'pill-green'}`}>
                        {acc.accountState === 'suspended' ? 'Suspended' : 'Active'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {acc.role !== 'admin' && (
                        <button
                          type="button"
                          className={`btn btn-sm ${acc.accountState === 'suspended' ? 'btn-primary' : 'btn-danger'}`}
                          onClick={() => toggleSuspendAccount(acc.id)}
                        >
                          {acc.accountState === 'suspended' ? 'Reactivate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'rooms' && (
        <div className="card card-pad table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Room ID</th>
                <th>Category</th>
                <th>Title</th>
                <th>Seller / Buyer</th>
                <th>Value</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => openRoom(r.id)}>
                  <td className="mono"><strong>{r.id}</strong></td>
                  <td>{CATEGORY_TEMPLATES[r.category].shortName}</td>
                  <td>{r.title}</td>
                  <td>{r.sellerName} / {r.buyerName ?? '—'}</td>
                  <td><strong>{formatBDT(r.price)}</strong></td>
                  <td><span className="pill pill-green">{r.status.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'verifications' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {verifications.map((ver) => (
            <div key={ver.id} className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <strong>{ver.userName}</strong>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {ver.id} · NID: {ver.nidNumber} · {ver.city} · Match: {ver.matchScore}%
                  </div>
                </div>
                <span className={`pill ${ver.status === 'approved' ? 'pill-green' : ver.status === 'rejected' ? 'pill-danger' : 'pill-gold'}`}>
                  {ver.status.toUpperCase()}
                </span>
              </div>
              {ver.status === 'pending' && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => rejectVerification(ver.id, 'Retake live frame.')}>
                    <XCircle size={15} /> Reject
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => approveVerification(ver.id)}>
                    <CheckCircle2 size={15} /> Approve Verified Badge
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {section === 'disputes' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {disputes.map((dsp) => (
            <div key={dsp.id} className="card card-pad" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {dsp.id} · Room {dsp.roomId}
                  </span>
                  <h3 style={{ fontSize: '1.05rem' }}>{dsp.roomTitle}</h3>
                  <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
                    Buyer proof: <strong>{dsp.buyerEvidence.length}</strong> · Seller proof: <strong>{dsp.sellerEvidence.length}</strong>
                  </p>
                </div>
                <div className="price">{formatBDT(dsp.amount)}</div>
              </div>
              {dsp.status !== 'resolved' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => resolveDispute(dsp.id, 'refund_buyer', 'Buyer evidence verified. Refund issued.')}>
                    Refund Buyer
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => resolveDispute(dsp.id, 'release_seller', 'Seller delivery proof verified. Released.')}>
                    Release Seller
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => resolveDispute(dsp.id, 'account_suspended', 'Account suspended after violation.')}>
                    <Ban size={14} /> Suspend &amp; Refund
                  </button>
                </div>
              ) : (
                <span className="pill pill-green" style={{ justifySelf: 'start' }}>
                  Resolved: {dsp.resolution.replace('_', ' ')}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {section === 'audit' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileKey2 size={17} color="var(--green-700)" />
            <h2 style={{ fontSize: '1.08rem' }}>Transaction &amp; Security Logs</h2>
          </div>
          {auditLogs.map((log) => (
            <div key={log.id} className="mini-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '0.82rem' }}>{log.actor}</strong>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.target}</span>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.action}</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.timestamp}</span>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  )
}
