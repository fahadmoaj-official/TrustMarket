import {
  Activity,
  Ban,
  CheckCircle2,
  Eye,
  FileKey2,
  FileText,
  LayoutDashboard,
  Loader2,
  Lock,
  Scale,
  Search,
  ShieldAlert,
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
import { useActionBusy } from '../hooks/useActionBusy'
import type { DisputeRecord, VerificationSubmission } from '../types'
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
    issueStrike,
    freezeAccountPermanent,
    unfreezeAccount,
    resolveDispute,
    pendingVerificationCount,
    openDisputeCount,
    activeUserCount,
    resetDemoState,
  } = useApp()

  const [section, setSection] = useState<AdminSection>('overview')
  const [userSearch, setUserSearch] = useState('')
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null)
  const [selectedKyc, setSelectedKyc] = useState<VerificationSubmission | null>(null)
  const { isBusy, run } = useActionBusy()

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return accounts
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q),
    )
  }, [accounts, userSearch])

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={17} /> },
    { id: 'users', label: 'Users & Strikes', icon: <Users size={17} />, badge: activeUserCount },
    { id: 'rooms', label: 'Deal Rooms', icon: <Lock size={17} />, badge: rooms.length },
    { id: 'verifications', label: 'KYC & Gov API', icon: <UserCheck size={17} />, badge: pendingVerificationCount },
    { id: 'disputes', label: 'Disputes & PDF', icon: <Scale size={17} />, badge: openDisputeCount },
    { id: 'audit', label: 'Audit Logs', icon: <Activity size={17} /> },
  ]

  const exportCasePdf = (dsp: DisputeRecord) => {
    const room = rooms.find((r) => r.id === dsp.roomId)
    const buyer = accounts.find((a) => a.id === dsp.buyerId || a.id === room?.buyerId)
    const seller = accounts.find((a) => a.id === dsp.sellerId || a.id === room?.sellerId)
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
        <button type="button" className="btn btn-secondary btn-sm" disabled={isBusy('refresh')} onClick={() => void run('refresh', resetDemoState)}>
          {isBusy('refresh') && <Loader2 size={14} className="spin-icon" />}
          {isBusy('refresh') ? 'Refreshing...' : 'Refresh Database'}
        </button>
      </div>

      {section === 'overview' && (
        <div className="grid-4">
          <div className="card card-pad"><div className="kpi-label">Active Users</div><div className="kpi-val" style={{ color: 'var(--green-700)' }}>{activeUserCount}</div><span className="kpi-sub">of {accounts.length} total</span></div>
          <div className="card card-pad"><div className="kpi-label">Pending KYC</div><div className="kpi-val" style={{ color: 'var(--gold-600)' }}>{pendingVerificationCount}</div><span className="kpi-sub">BD Gov API Queue</span></div>
          <div className="card card-pad"><div className="kpi-label">Open Disputes</div><div className="kpi-val" style={{ color: openDisputeCount ? 'var(--danger-600)' : 'var(--green-700)' }}>{openDisputeCount}</div><span className="kpi-sub">View Details &amp; PDF</span></div>
          <div className="card card-pad"><div className="kpi-label">Flagged (2+ Strikes)</div><div className="kpi-val" style={{ color: 'var(--danger-600)' }}>{accounts.filter((a) => a.strikes >= 2).length}</div><span className="kpi-sub">Red / Freeze Queue</span></div>
        </div>
      )}

      {/* USERS & 3-STRIKE SYSTEM (0=Green, 1=Yellow, 2=Red, 3=Freeze Recommended!) */}
      {section === 'users' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <div style={{ position: 'relative', maxWidth: 360 }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input className="input" style={{ paddingLeft: 36 }} placeholder="Search user..." value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Account</th><th>Strikes</th><th>Score</th><th>State</th><th style={{ textAlign: 'right' }}>Compliance Action</th></tr></thead>
              <tbody>
                {filteredUsers.map((acc) => {
                  const rowTone =
                    acc.accountState === 'frozen'
                      ? { background: '#e2e8f0' }
                      : acc.strikes >= 3
                        ? { background: '#fee2e2', boxShadow: 'inset 4px 0 0 #7f1d1d' }
                        : acc.strikes === 2
                          ? { background: '#fff7ed', boxShadow: 'inset 4px 0 0 #f97316' }
                          : acc.strikes === 1
                            ? { background: '#fefce8', boxShadow: 'inset 4px 0 0 #eab308' }
                            : undefined
                  return (
                    <tr key={acc.id} style={rowTone}>
                      <td>
                        <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                          {acc.name} {acc.verificationStatus === 'verified' && <VerifiedBadge size={14} />}
                        </div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {acc.id} · @{acc.username} · NID: {acc.nidFull}
                        </div>
                      </td>
                      <td>
                        <span className={`pill ${acc.strikes >= 3 ? 'strike-pill-3' : acc.strikes === 2 ? 'strike-pill-2' : acc.strikes === 1 ? 'strike-pill-1' : 'pill-green'}`}>
                          {acc.strikes}/3 {acc.strikes === 1 ? '(Yellow)' : acc.strikes === 2 ? '(Orange)' : acc.strikes >= 3 ? '(Permanent Ban Rec.)' : ''}
                        </span>
                      </td>
                      <td><strong>{acc.reliability.score || '—'}</strong>/100</td>
                      <td><span className={`pill ${acc.accountState === 'frozen' ? 'pill-danger' : 'pill-green'}`}>{acc.accountState === 'frozen' ? 'FROZEN' : 'Active'}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        {acc.role !== 'admin' && (
                          acc.accountState === 'frozen' ? (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={isBusy(`unfreeze-${acc.id}`)}
                                onClick={() => void run(`unfreeze-${acc.id}`, () => unfreezeAccount(acc.id, false))}
                              >
                                {isBusy(`unfreeze-${acc.id}`) && <Loader2 size={13} className="spin-icon" />}
                                Unfreeze Account
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={isBusy(`reset-${acc.id}`)}
                                onClick={() => void run(`reset-${acc.id}`, () => unfreezeAccount(acc.id, true))}
                              >
                                {isBusy(`reset-${acc.id}`) && <Loader2 size={13} className="spin-icon" />}
                                Reset Strikes
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              {acc.strikes < 3 ? (
                                <button
                                  type="button"
                                  className="btn btn-gold btn-sm"
                                  disabled={isBusy(`strike-${acc.id}`)}
                                  onClick={() => void run(`strike-${acc.id}`, () => issueStrike(acc.id, 'Confirmed violation during Admin review'))}
                                >
                                  {isBusy(`strike-${acc.id}`) ? <Loader2 size={13} className="spin-icon" /> : <ShieldAlert size={13} />} +1 Strike
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  disabled={isBusy(`freeze-${acc.id}`)}
                                  onClick={() => void run(`freeze-${acc.id}`, () => freezeAccountPermanent(acc.id))}
                                >
                                  {isBusy(`freeze-${acc.id}`) ? <Loader2 size={13} className="spin-icon" /> : <Ban size={13} />} Freeze Account
                                </button>
                              )}
                            </div>
                          )
                        )}
                      </td>
                    </tr>
                  )
                })}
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
                  <td style={{ fontSize: '0.76rem' }}>{r.hasSellerSelfie || r.sellerSelfie ? 'S✓ ' : 'S— '}{r.hasBuyerSelfie || r.buyerSelfie ? 'B✓' : 'B—'}</td>
                  <td><strong>{formatBDT(r.price)}</strong></td>
                  <td><span className="pill pill-green">{r.status.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* KYC QUEUE WITH VIEW DETAILS MODAL */}
      {section === 'verifications' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {verifications.map((ver) => (
            <div key={ver.id} className="card card-pad room-list-row">
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <strong>{ver.userName}</strong>
                  <span className={`pill ${ver.govApiStatus === 'matched' ? 'pill-green' : 'pill-gold'}`}>
                    BD Gov API: {ver.govApiStatus === 'matched' ? 'MATCHED ✓' : 'Checking...'}
                  </span>
                  <span className={`pill ${ver.status === 'approved' ? 'pill-green' : ver.status === 'rejected' ? 'pill-danger' : 'pill-gold'}`}>
                    {ver.status.toUpperCase()}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                  {ver.id} · {ver.city} · Match: {ver.matchScore}%
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedKyc(ver)}>
                <Eye size={14} /> View Details
              </button>
            </div>
          ))}
        </div>
      )}

      {/* DISPUTES LIST */}
      {section === 'disputes' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {disputes.map((dsp) => (
            <div key={dsp.id} className="card card-pad room-list-row">
              <div>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {dsp.id} · Room {dsp.roomId}
                </div>
                <h3 style={{ fontSize: '1.03rem' }}>{dsp.roomTitle}</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {dsp.buyerName} vs {dsp.sellerName} {dsp.autoReleasedDeal ? '· (Auto-released after 6h)' : ''}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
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
            <h2 style={{ fontSize: '1.08rem' }}>Security &amp; Audit Logs</h2>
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

      {/* ADMIN KYC VIEW DETAILS MODAL */}
      {selectedKyc && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedKyc(null)}>
          <div className="modal-panel" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.3rem' }}>KYC Review — {selectedKyc.userName}</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedKyc(null)}><X size={18} /></button>
            </div>
            <div className="grid-2" style={{ gap: 10, marginBottom: 14, fontSize: '0.86rem' }}>
              <div className="mini-row"><span>Full NID (Unmasked)</span><strong className="mono">{selectedKyc.nidNumber}</strong></div>
              <div className="mini-row"><span>BD Gov API</span><strong style={{ color: 'var(--green-700)' }}>{selectedKyc.govApiStatus?.toUpperCase()}</strong></div>
              <div className="mini-row"><span>Phone</span><strong>{selectedKyc.phone}</strong></div>
              <div className="mini-row"><span>Email</span><strong>{selectedKyc.email}</strong></div>
              <div className="mini-row"><span>City</span><strong>{selectedKyc.city}</strong></div>
              <div className="mini-row"><span>Face Match Score</span><strong>{selectedKyc.matchScore}%</strong></div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              {selectedKyc.nidFrontPreview && <img src={selectedKyc.nidFrontPreview} alt="NID Front" style={{ width: 132, height: 84, objectFit: 'cover', borderRadius: 8 }} />}
              {selectedKyc.nidBackPreview && <img src={selectedKyc.nidBackPreview} alt="NID Back" style={{ width: 132, height: 84, objectFit: 'cover', borderRadius: 8 }} />}
              {selectedKyc.selfiePreview && <img src={selectedKyc.selfiePreview} alt="Center" style={{ width: 108, height: 84, objectFit: 'cover', borderRadius: 8 }} />}
              {selectedKyc.faceLeftPreview && <img src={selectedKyc.faceLeftPreview} alt="Left" style={{ width: 108, height: 84, objectFit: 'cover', borderRadius: 8 }} />}
              {selectedKyc.faceRightPreview && <img src={selectedKyc.faceRightPreview} alt="Right" style={{ width: 108, height: 84, objectFit: 'cover', borderRadius: 8 }} />}
            </div>
            {selectedKyc.status === 'pending' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
                {selectedKyc.govApiStatus !== 'matched' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={isBusy(`gov-${selectedKyc.id}`)}
                    onClick={() => void run(`gov-${selectedKyc.id}`, () => runGovApiCheck(selectedKyc.id))}
                  >
                    {isBusy(`gov-${selectedKyc.id}`) && <Loader2 size={14} className="spin-icon" />}
                    Re-check BD Gov API
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={isBusy(`rej-${selectedKyc.id}`)}
                  onClick={() => void run(`rej-${selectedKyc.id}`, async () => { await rejectVerification(selectedKyc.id, 'Retake live frame.'); setSelectedKyc(null) })}
                >
                  {isBusy(`rej-${selectedKyc.id}`) ? <Loader2 size={15} className="spin-icon" /> : <XCircle size={15} />} Reject
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={selectedKyc.govApiStatus !== 'matched' || isBusy(`app-${selectedKyc.id}`)}
                  onClick={() => void run(`app-${selectedKyc.id}`, async () => { await approveVerification(selectedKyc.id); setSelectedKyc(null) })}
                >
                  {isBusy(`app-${selectedKyc.id}`) ? <Loader2 size={15} className="spin-icon" /> : <CheckCircle2 size={15} />} Approve Verified Badge
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADMIN DISPUTE VIEW DETAILS MODAL (Strikes instead of blind refund after 6h!) */}
      {selectedDispute && (() => {
        const room = rooms.find((r) => r.id === selectedDispute.roomId)
        const seller = accounts.find((a) => a.id === selectedDispute.sellerId)
        const sellerStrikes = seller?.strikes ?? 0
        return (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedDispute(null)}>
            <div className="modal-panel" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontSize: '1.28rem' }}>{selectedDispute.roomTitle}</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedDispute(null)}><X size={18} /></button>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                <strong>{selectedDispute.reason}:</strong> {selectedDispute.description}
              </p>

              {/* Private Selfies */}
              <div className="grid-2" style={{ gap: 12, marginBottom: 14 }}>
                <div className="card" style={{ padding: 10 }}>
                  <strong style={{ fontSize: '0.8rem' }}>Buyer Private Selfie</strong>
                  {room?.buyerSelfie ? <img src={room.buyerSelfie} alt="Buyer" style={{ width: '100%', maxHeight: 150, objectFit: 'cover', borderRadius: 8, marginTop: 6 }} /> : <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6 }}>Not recorded</div>}
                </div>
                <div className="card" style={{ padding: 10 }}>
                  <strong style={{ fontSize: '0.8rem' }}>Seller Private Selfie (Strikes: {sellerStrikes}/3)</strong>
                  {room?.sellerSelfie ? <img src={room.sellerSelfie} alt="Seller" style={{ width: '100%', maxHeight: 150, objectFit: 'cover', borderRadius: 8, marginTop: 6 }} /> : <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6 }}>Not recorded</div>}
                </div>
              </div>

              {/* Evidence */}
              <div className="grid-2" style={{ gap: 12, marginBottom: 14 }}>
                <div className="evidence-col">
                  <div className="evidence-col-head buyer">Buyer Proof ({selectedDispute.buyerEvidence.length})</div>
                  {selectedDispute.buyerEvidence.map((e) => <div key={e.id} className="evidence-item"><strong>{e.label}</strong><span>{e.note}</span></div>)}
                </div>
                <div className="evidence-col">
                  <div className="evidence-col-head seller">Seller Proof ({selectedDispute.sellerEvidence.length})</div>
                  {selectedDispute.sellerEvidence.map((e) => <div key={e.id} className="evidence-item"><strong>{e.label}</strong><span>{e.note}</span></div>)}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => exportCasePdf(selectedDispute)}>
                  <FileText size={15} /> Unmasked Police PDF
                </button>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {selectedDispute.status !== 'resolved' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-gold btn-sm"
                        disabled={isBusy(`dsp-s-${selectedDispute.id}`)}
                        onClick={() => void run(`dsp-s-${selectedDispute.id}`, async () => { await resolveDispute(selectedDispute.id, 'strike_seller', 'Seller at fault — strike issued & rating lowered.'); setSelectedDispute(null) })}
                      >
                        {isBusy(`dsp-s-${selectedDispute.id}`) ? <Loader2 size={14} className="spin-icon" /> : <ShieldAlert size={14} />} Strike Seller ({sellerStrikes}/3 → {Math.min(3, sellerStrikes + 1)}/3)
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={isBusy(`dsp-d-${selectedDispute.id}`)}
                        onClick={() => void run(`dsp-d-${selectedDispute.id}`, async () => { await resolveDispute(selectedDispute.id, 'release_seller', 'Seller proof valid — closed.'); setSelectedDispute(null) })}
                      >
                        {isBusy(`dsp-d-${selectedDispute.id}`) && <Loader2 size={14} className="spin-icon" />}
                        Dismiss Complaint
                      </button>
                      {sellerStrikes >= 2 && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy(`dsp-f-${selectedDispute.id}`)}
                          onClick={() => void run(`dsp-f-${selectedDispute.id}`, async () => { await resolveDispute(selectedDispute.id, 'account_frozen', '3rd strike reached — account permanently frozen.'); setSelectedDispute(null) })}
                        >
                          {isBusy(`dsp-f-${selectedDispute.id}`) ? <Loader2 size={14} className="spin-icon" /> : <Ban size={14} />} Recommend Freeze (Permanent)
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </DashboardShell>
  )
}
