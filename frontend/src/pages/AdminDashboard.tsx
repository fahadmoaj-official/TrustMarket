import {
  Activity,
  Ban,
  CheckCircle2,
  Eye,
  FileKey2,
  FileText,
  LayoutDashboard,
  Lock,
  Scale,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'
import type { DisputeRecord } from '../types'
import { openLegalReportPdf } from '../utils/exportLegalReport'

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
    runGovApiCheck,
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
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null)

  const totalEscrow = rooms.reduce((acc, r) => acc + r.price, 0)
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.city.toLowerCase().includes(q),
    )
  }, [accounts, userSearch])

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'users', label: 'Users & Scores', icon: <Users size={17} />, badge: activeUserCount },
    { id: 'rooms', label: 'Deal Rooms', icon: <Lock size={17} />, badge: rooms.length },
    { id: 'verifications', label: 'KYC & Gov API', icon: <UserCheck size={17} />, badge: pendingVerificationCount },
    { id: 'disputes', label: 'Disputes & PDF', icon: <Scale size={17} />, badge: openDisputeCount },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={17} /> },
  ]

  const exportCasePdf = (dsp: DisputeRecord) => {
    const room = rooms.find((r) => r.id === dsp.roomId)
    const buyer = accounts.find((a) => a.id === room?.buyerId || a.name === dsp.buyerName)
    const seller = accounts.find((a) => a.id === room?.sellerId || a.name === dsp.sellerName)
    openLegalReportPdf(dsp, room, buyer, seller)
  }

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
          <span className="eyebrow"><ShieldCheck size={14} /> Owner Console · {user.email}</span>
          <h1 style={{ fontSize: 'clamp(1.45rem, 2.4vw, 1.95rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={resetDemoState}>Reset Demo</button>
      </div>

      {section === 'overview' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="grid-4">
            <div className="card card-pad"><div className="kpi-label">Active Users</div><div className="kpi-val" style={{ color: 'var(--green-700)' }}>{activeUserCount}</div><span className="kpi-sub">of {accounts.length} total</span></div>
            <div className="card card-pad"><div className="kpi-label">Saved Deal Rooms</div><div className="kpi-val">{rooms.length}</div><span className="kpi-sub">{formatBDT(totalEscrow)} tracked</span></div>
            <div className="card card-pad"><div className="kpi-label">Pending KYC</div><div className="kpi-val" style={{ color: 'var(--gold-600)' }}>{pendingVerificationCount}</div><span className="kpi-sub">BD Gov API Queue</span></div>
            <div className="card card-pad"><div className="kpi-label">Open Disputes</div><div className="kpi-val" style={{ color: openDisputeCount ? 'var(--danger-600)' : 'var(--green-700)' }}>{openDisputeCount}</div><span className="kpi-sub">PDF export ready</span></div>
          </div>

          <div className="card card-pad">
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Recent Deal Rooms</h2>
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
        </div>
      )}

      {section === 'users' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input className="input" style={{ paddingLeft: 36 }} placeholder="Search user..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Account</th><th>Reliability</th><th>Sold / Bought</th><th>Status</th><th style={{ textAlign: 'right' }}>Action</th></tr></thead>
              <tbody>
                {filteredUsers.map((acc) => (
                  <tr key={acc.id}>
                    <td>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                        {acc.name} {acc.verificationStatus === 'verified' && <VerifiedBadge size={14} />}
                      </div>
                      <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{acc.email}</div>
                    </td>
                    <td><strong>{acc.reliability.score || '—'}</strong>/100</td>
                    <td>{acc.reliability.successfulSales} / {acc.reliability.successfulPurchases}</td>
                    <td><span className={`pill ${acc.accountState === 'suspended' ? 'pill-danger' : 'pill-green'}`}>{acc.accountState === 'suspended' ? 'Suspended' : 'Active'}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      {acc.role !== 'admin' && (
                        <button type="button" className={`btn btn-sm ${acc.accountState === 'suspended' ? 'btn-primary' : 'btn-danger'}`} onClick={() => toggleSuspendAccount(acc.id)}>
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
            <thead><tr><th>Room ID</th><th>Category</th><th>Title</th><th>Selfies</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => openRoom(r.id)}>
                  <td className="mono"><strong>{r.id}</strong></td>
                  <td>{CATEGORY_TEMPLATES[r.category].shortName}</td>
                  <td>{r.title}</td>
                  <td style={{ fontSize: '0.76rem' }}>
                    {r.sellerSelfie ? 'S✓ ' : 'S— '}
                    {r.buyerSelfie ? 'B✓' : 'B—'}
                  </td>
                  <td><strong>{formatBDT(r.price)}</strong></td>
                  <td><span className="pill pill-green">{r.status.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* KYC QUEUE WITH FULL NID + 3 FACE SHOTS + HIDDEN BD GOV API STATUS */}
      {section === 'verifications' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {verifications.map((ver) => (
            <div key={ver.id} className="card card-pad" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '1.06rem' }}>{ver.userName}</strong>
                    <span className={`pill ${ver.govApiStatus === 'matched' ? 'pill-green' : 'pill-gold'}`}>
                      BD Gov API: {ver.govApiStatus === 'matched' ? 'MATCHED ✓' : 'Checking...'}
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                    {ver.id} · NID: {ver.nidNumber} · {ver.city} · Ref: {ver.govApiRef ?? '—'} · Match: {ver.matchScore}%
                  </div>
                </div>
                <span className={`pill ${ver.status === 'approved' ? 'pill-green' : ver.status === 'rejected' ? 'pill-danger' : 'pill-gold'}`}>
                  {ver.status.toUpperCase()}
                </span>
              </div>

              {/* All Captured Angles: NID Front, NID Back, Center, Left, Right */}
              {(ver.nidFrontPreview || ver.selfiePreview) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {ver.nidFrontPreview && <img src={ver.nidFrontPreview} alt="NID Front" style={{ width: 120, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />}
                  {ver.nidBackPreview && <img src={ver.nidBackPreview} alt="NID Back" style={{ width: 120, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />}
                  {ver.selfiePreview && <img src={ver.selfiePreview} alt="Center Face" style={{ width: 100, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />}
                  {ver.faceLeftPreview && <img src={ver.faceLeftPreview} alt="Left Face" style={{ width: 100, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />}
                  {ver.faceRightPreview && <img src={ver.faceRightPreview} alt="Right Face" style={{ width: 100, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />}
                </div>
              )}

              {ver.status === 'pending' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {ver.govApiStatus !== 'matched' && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => runGovApiCheck(ver.id)}>
                      Re-check BD Gov API
                    </button>
                  )}
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => rejectVerification(ver.id, 'Retake live frame.')}>
                    <XCircle size={15} /> Reject
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={ver.govApiStatus !== 'matched'}
                    onClick={() => approveVerification(ver.id)}
                  >
                    <CheckCircle2 size={15} /> Approve Verified Badge
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* DISPUTES LIST WITH VIEW DETAILS + 3-PAGE POLICE/CYBER CRIME PDF */}
      {section === 'disputes' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {disputes.map((dsp) => (
            <div key={dsp.id} className="card card-pad" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
              <div>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {dsp.id} · Room {dsp.roomId} · {dsp.createdAt}
                </div>
                <h3 style={{ fontSize: '1.05rem', marginTop: 2 }}>{dsp.roomTitle}</h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {dsp.buyerName} vs {dsp.sellerName} · Buyer Proof: {dsp.buyerEvidence.length} · Seller Proof: {dsp.sellerEvidence.length}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <strong className="price">{formatBDT(dsp.amount)}</strong>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedDispute(dsp)}>
                  <Eye size={14} /> View Details
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => exportCasePdf(dsp)}>
                  <FileText size={14} /> Police PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'audit' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileKey2 size={17} color="var(--green-700)" />
            <h2 style={{ fontSize: '1.08rem' }}>Security &amp; Deal Logs</h2>
          </div>
          {auditLogs.map((log) => (
            <div key={log.id} className="mini-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 2 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: '0.82rem' }}>{log.actor}</strong>
                <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{log.target}</span>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{log.action}</span>
            </div>
          ))}
        </div>
      )}

      {/* FULL DISPUTE DETAILS MODAL (Private Selfies + Evidence + Decision + Legal PDF) */}
      {selectedDispute && (() => {
        const room = rooms.find((r) => r.id === selectedDispute.roomId)
        return (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedDispute(null)}>
            <div className="modal-panel" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                <div>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Case {selectedDispute.id} · Room {selectedDispute.roomId}
                  </span>
                  <h2 style={{ fontSize: '1.3rem' }}>{selectedDispute.roomTitle}</h2>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedDispute(null)}><X size={18} /></button>
              </div>

              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
                <strong>{selectedDispute.reason}:</strong> {selectedDispute.description}
              </p>

              {/* Private Deal Selfies (ADMIN ONLY) */}
              <div className="grid-2" style={{ gap: 12, marginBottom: 16 }}>
                <div className="card" style={{ padding: 12 }}>
                  <strong style={{ fontSize: '0.82rem', color: 'var(--green-900)' }}>Private Buyer Selfie ({selectedDispute.buyerName})</strong>
                  {room?.buyerSelfie ? (
                    <img src={room.buyerSelfie} alt="Buyer selfie" style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8, marginTop: 8 }} />
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>No deal-time selfie recorded in this room.</div>
                  )}
                </div>
                <div className="card" style={{ padding: 12 }}>
                  <strong style={{ fontSize: '0.82rem', color: 'var(--gold-700)' }}>Private Seller Selfie ({selectedDispute.sellerName})</strong>
                  {room?.sellerSelfie ? (
                    <img src={room.sellerSelfie} alt="Seller selfie" style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8, marginTop: 8 }} />
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>No deal-time selfie recorded in this room.</div>
                  )}
                </div>
              </div>

              <div className="grid-2" style={{ gap: 12, marginBottom: 16 }}>
                <div className="evidence-col">
                  <div className="evidence-col-head buyer">Buyer Proof ({selectedDispute.buyerEvidence.length})</div>
                  {selectedDispute.buyerEvidence.map((e) => (
                    <div key={e.id} className="evidence-item">
                      <strong>{e.label}</strong>
                      <span>{e.note}</span>
                      <small className="mono">{e.fileName}</small>
                    </div>
                  ))}
                </div>
                <div className="evidence-col">
                  <div className="evidence-col-head seller">Seller Proof ({selectedDispute.sellerEvidence.length})</div>
                  {selectedDispute.sellerEvidence.map((e) => (
                    <div key={e.id} className="evidence-item">
                      <strong>{e.label}</strong>
                      <span>{e.note}</span>
                      <small className="mono">{e.fileName}</small>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => exportCasePdf(selectedDispute)}>
                  <FileText size={15} /> Export Police / Cyber Crime PDF
                </button>
                {selectedDispute.status !== 'resolved' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => { resolveDispute(selectedDispute.id, 'refund_buyer', 'Refunded to buyer after evidence check.'); setSelectedDispute(null) }}>
                      Refund Buyer
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => { resolveDispute(selectedDispute.id, 'release_seller', 'Released to seller after proof check.'); setSelectedDispute(null) }}>
                      Release Seller
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => { resolveDispute(selectedDispute.id, 'account_suspended', 'Account suspended & buyer refunded.'); setSelectedDispute(null) }}>
                      <Ban size={14} /> Suspend &amp; Refund
                    </button>
                  </div>
                ) : (
                  <span className="pill pill-green">Resolved: {selectedDispute.resolution.replace('_', ' ')}</span>
                )}
              </div>
            </div>
          </div>
        )
      })()}
    </DashboardShell>
  )
}
