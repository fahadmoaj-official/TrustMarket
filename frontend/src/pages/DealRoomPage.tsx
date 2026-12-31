import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileUp,
  Lock,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { useState } from 'react'
import { ReliabilityCard } from '../components/ReliabilityCard'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'

const STEPS = [
  { key: 'proposal_draft', label: 'Proposal' },
  { key: 'proposal_locked', label: 'Locked' },
  { key: 'escrow_funded', label: 'Escrow' },
  { key: 'delivered', label: 'Verify' },
  { key: 'completed', label: 'Done' },
]

function stepPosition(status: string): number {
  if (status === 'proposal_draft') return 0
  if (status === 'proposal_locked') return 1
  if (status === 'escrow_funded') return 2
  if (status === 'delivered' || status === 'disputed') return 3
  return 4
}

export function DealRoomPage() {
  const {
    rooms,
    activeRoomId,
    accounts,
    user,
    navigate,
    showToast,
    acceptAndLockProposal,
    fundEscrow,
    submitDeliveryProof,
    toggleChecklistItem,
    confirmAndRelease,
    sendRoomMessage,
    submitRoomDispute,
  } = useApp()

  const room = rooms.find((r) => r.id === activeRoomId) ?? rooms[0]
  const [chatText, setChatText] = useState('')
  const [deliveryNote, setDeliveryNote] = useState('')
  const [deliveryFile, setDeliveryFile] = useState('delivery-confirmation.png')
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [showDispute, setShowDispute] = useState(false)
  const [disputeReason, setDisputeReason] = useState('Item not received or invalid reference')
  const [disputeDesc, setDisputeDesc] = useState('')
  const [disputeFile, setDisputeFile] = useState('buyer-proof-screenshot.png')

  if (!room) {
    return (
      <section className="section">
        <div className="container">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>
            ← Back to Deal Rooms
          </button>
        </div>
      </section>
    )
  }

  const template = CATEGORY_TEMPLATES[room.category]
  const sellerProfile = accounts.find((a) => a.id === room.sellerId) ?? {
    ...user,
    id: room.sellerId,
    name: room.sellerName,
    verificationStatus: room.sellerVerified ? 'verified' : 'unverified',
  }
  const currentPos = stepPosition(room.status)
  const isLockedOrLater = currentPos >= 1
  const allChecked = room.checklist.every((c) => c.checked)

  const handleCopyId = () => {
    void navigator.clipboard?.writeText(room.id).catch(() => undefined)
    showToast(`Copied Room ID: ${room.id}`)
  }

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatText.trim()) return
    sendRoomMessage(room.id, chatText)
    setChatText('')
  }

  const handleDeliver = (e: React.FormEvent) => {
    e.preventDefault()
    submitDeliveryProof(
      room.id,
      deliveryNote.trim() || 'Delivered verified digital ticket / license as proposed.',
      deliveryFile,
    )
    setDeliveryNote('')
  }

  const handleOpenDispute = (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeDesc.trim()) return
    submitRoomDispute({
      roomId: room.id,
      reason: disputeReason,
      description: disputeDesc.trim(),
      evidence: [
        {
          submittedByRole: user.id === room.sellerId ? 'seller' : 'buyer',
          submittedByName: user.name,
          label: 'Submitted Room Evidence',
          fileName: disputeFile,
          type: 'screenshot',
          note: disputeDesc.trim(),
        },
      ],
    })
    setShowDispute(false)
    setDisputeDesc('')
  }

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        {/* Top Room Header */}
        <div className="room-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('rooms')}>
              <ArrowLeft size={16} /> Rooms
            </button>
            <button type="button" className="room-code-pill mono" onClick={handleCopyId} title="Click to copy Room ID">
              {room.id} <Copy size={13} />
            </button>
            <span className="pill pill-green">{template.shortName}</span>
            {room.status === 'disputed' && <span className="pill pill-danger">Disputed · Frozen</span>}
            {room.status === 'completed' && <span className="pill pill-green">Completed ✓</span>}
            {room.status === 'refunded' && <span className="pill pill-neutral">Refunded</span>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'block' }}>Protected Deal Value</span>
            <strong className="price">{formatBDT(room.price)}</strong>
          </div>
        </div>

        {/* Minimal Horizontal Step Bar */}
        <div className="room-stepper">
          {STEPS.map((s, idx) => (
            <div key={s.key} className={`room-step ${idx <= currentPos ? 'done' : ''} ${idx === currentPos ? 'current' : ''}`}>
              <span>{idx < currentPos ? '✓' : idx + 1}</span>
              <small>{s.label}</small>
            </div>
          ))}
        </div>

        {/* Split Layout: Main Proposal/Action Area + Chat/Reliability Sidebar */}
        <div className="room-grid">
          <div style={{ display: 'grid', gap: 18 }}>
            {/* Locked Proposal Card */}
            <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h1 style={{ fontSize: '1.35rem', marginBottom: 4 }}>{room.title}</h1>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Delivery window: {room.deliveryWindow} · {room.providerName}
                  </div>
                </div>
                <span className={`pill ${isLockedOrLater ? 'pill-green' : 'pill-gold'}`}>
                  <Lock size={12} /> {isLockedOrLater ? 'Terms Locked' : 'Draft Proposal'}
                </span>
              </div>

              <div className="proposal-fields-grid">
                {room.proposalFields.map((f) => (
                  <div key={f.key} className="proposal-field-box">
                    <span>{f.label}</span>
                    <strong className={f.maskedUntilLocked ? 'mono' : ''}>
                      {f.maskedUntilLocked && !isLockedOrLater
                        ? '•••• Hidden until locked'
                        : f.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: '0.78rem', color: 'var(--green-900)', background: 'var(--green-50)', border: '1px solid var(--green-200)', padding: '9px 12px', borderRadius: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
                <ShieldCheck size={16} />
                <span>
                  TrustMarket is a trusted transaction layer — not a financial institution. Funds are secured via an authorized payment provider until verification completes.
                </span>
              </div>

              {/* STAGE 1: Accept & Lock Proposal */}
              {room.status === 'proposal_draft' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => acceptAndLockProposal(room.id)}
                  >
                    <Lock size={16} /> Accept &amp; Lock Proposal
                  </button>
                </div>
              )}

              {/* STAGE 2: Authorized Escrow Payment */}
              {room.status === 'proposal_locked' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <span style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Proposal locked! Secure <strong>{formatBDT(room.price)}</strong> via authorized payment provider so seller can deliver safely.
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => fundEscrow(room.id)}
                  >
                    <ShieldCheck size={16} /> Pay {formatBDT(room.price)} (Escrow Protected)
                  </button>
                </div>
              )}

              {/* STAGE 3: Seller Delivers Proof */}
              {room.status === 'escrow_funded' && (
                <form onSubmit={handleDeliver} style={{ display: 'grid', gap: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--green-900)' }}>
                    Payment Done ✓ — Seller: submit delivery &amp; proof below
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <input
                      className="input"
                      placeholder="Delivery note (e.g., sent e-ticket PDF to buyer email)"
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                    />
                    <input
                      className="input mono"
                      placeholder="Proof filename"
                      value={deliveryFile}
                      onChange={(e) => setDeliveryFile(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-gold btn-sm" style={{ justifySelf: 'start' }}>
                    <FileUp size={15} /> Submit Delivery Proof
                  </button>
                </form>
              )}

              {/* STAGE 4: Buyer Checklist Verification + Rate OR Dispute */}
              {room.status === 'delivered' && (
                <div style={{ display: 'grid', gap: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  {room.deliveryNote && (
                    <div className="mini-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                      <strong style={{ fontSize: '0.82rem', color: 'var(--green-900)' }}>Seller Delivery Note &amp; Proof</strong>
                      <span style={{ fontSize: '0.83rem' }}>{room.deliveryNote}</span>
                      {room.deliveryProofFile && (
                        <span className="pill pill-neutral mono" style={{ fontSize: '0.72rem' }}>
                          {room.deliveryProofFile}
                        </span>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'grid', gap: 8 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                      Verify Every Requirement Before Releasing Payment:
                    </div>
                    {room.checklist.map((item) => (
                      <label
                        key={item.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid',
                          borderColor: item.checked ? 'var(--green-300, var(--green-400))' : 'var(--border)',
                          background: item.checked ? 'var(--green-50)' : '#fff',
                          cursor: 'pointer',
                          fontSize: '0.86rem',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => toggleChecklistItem(room.id, item.id)}
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>

                  {/* Quick Rating Input */}
                  <div style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Rate Seller Experience</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            style={{ background: 'none', border: 'none', padding: 2 }}
                          >
                            <Star
                              size={19}
                              color="#D97706"
                              fill={n <= rating ? '#F59E0B' : 'none'}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      className="input"
                      placeholder="Short verified review comment (optional)"
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowDispute((d) => !d)}>
                      <AlertTriangle size={15} /> Problem? Open Evidence Dispute
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!allChecked}
                      onClick={() => confirmAndRelease(room.id, rating, reviewText)}
                    >
                      <CheckCircle2 size={16} /> Confirm All &amp; Release {formatBDT(room.price)}
                    </button>
                  </div>
                </div>
              )}

              {/* COMPLETED SUMMARY */}
              {room.status === 'completed' && (
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--green-50)', border: '1px solid var(--green-200)', display: 'grid', gap: 6 }}>
                  <div style={{ fontWeight: 700, color: 'var(--green-900)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CheckCircle2 size={17} /> Verified Complete — Payment Released
                  </div>
                  {room.buyerRating && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Buyer rating: <strong style={{ color: 'var(--gold-700)' }}>{'★'.repeat(room.buyerRating)}</strong>
                      {room.buyerReviewComment ? ` — "${room.buyerReviewComment}"` : ''}
                    </div>
                  )}
                </div>
              )}

              {/* EVIDENCE-BASED DISPUTE FORM */}
              {showDispute && room.status !== 'completed' && (
                <form onSubmit={handleOpenDispute} style={{ padding: 14, borderRadius: 12, background: 'var(--danger-50)', border: '1px solid #fecaca', display: 'grid', gap: 10 }}>
                  <strong style={{ fontSize: '0.9rem', color: 'var(--danger-700)' }}>
                    Evidence-Based Dispute (Escrow Will Freeze Immediately)
                  </strong>
                  <input className="input" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
                  <textarea
                    className="textarea"
                    placeholder="Explain what failed verification. Attach screenshot or proof details..."
                    value={disputeDesc}
                    onChange={(e) => setDisputeDesc(e.target.value)}
                    required
                  />
                  <input
                    className="input mono"
                    placeholder="Evidence filename (e.g., error-screenshot.png)"
                    value={disputeFile}
                    onChange={(e) => setDisputeFile(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDispute(false)}>Cancel</button>
                    <button type="submit" className="btn btn-danger btn-sm">Submit Dispute &amp; Freeze</button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: Reliability Profile + Real-Time Room Chat */}
          <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Seller Reliability Score
              </div>
              <ReliabilityCard profile={sellerProfile} compact />
            </div>

            <div className="card chat-card">
              <div className="chat-head">
                <strong style={{ fontSize: '0.92rem' }}>Room Conversation</strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <VerifiedBadge size={12} /> Logged &amp; Private
                </span>
              </div>

              <div className="chat-messages">
                {room.messages.map((m) => (
                  <div key={m.id} className={`chat-msg role-${m.senderRole}`}>
                    {m.senderRole !== 'system' && (
                      <div className="chat-msg-meta">
                        <strong>{m.senderName}</strong> · {m.timestamp}
                      </div>
                    )}
                    <div className="chat-msg-bubble">{m.text}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="chat-input-bar">
                <input
                  className="input"
                  placeholder="Write a message inside the room..."
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
                  <Send size={15} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
