import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileUp,
  Lock,
  Paperclip,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { DealSelfieModal } from '../components/DealSelfieModal'
import { ReliabilityCard } from '../components/ReliabilityCard'
import { TrustPayModal } from '../components/TrustPayModal'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { COPY } from '../data/i18n'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'

const STEPS = [
  { key: 'proposal_draft', label: 'Offer' },
  { key: 'proposal_locked', label: 'Locked' },
  { key: 'escrow_funded', label: 'Paid' },
  { key: 'delivered', label: 'Check (6h)' },
  { key: 'completed', label: 'Done' },
]

function stepPosition(status: string): number {
  if (status === 'proposal_draft') return 0
  if (status === 'proposal_locked') return 1
  if (status === 'escrow_funded') return 2
  if (status === 'delivered' || status === 'disputed') return 3
  return 4
}

function readAttachment(file: File, cb: (res: { name: string; preview?: string }) => void) {
  if (file.type.startsWith('image/') && file.size < 1.5 * 1024 * 1024) {
    const reader = new FileReader()
    reader.onload = () => cb({ name: file.name, preview: String(reader.result) })
    reader.onerror = () => cb({ name: file.name })
    reader.readAsDataURL(file)
  } else {
    cb({ name: file.name })
  }
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return '00:00:00'
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
}

export function DealRoomPage() {
  const {
    rooms,
    activeRoomId,
    accounts,
    user,
    lang,
    isAuthenticated,
    canAccessRoom,
    navigate,
    showToast,
    acceptAndLockProposal,
    fundEscrow,
    submitDeliveryProof,
    revealDelivery,
    fastForwardInspectionExpiry,
    toggleChecklistItem,
    confirmAndRelease,
    updateLateReview,
    sendRoomMessage,
    signalTyping,
    submitRoomDispute,
  } = useApp()

  const t = COPY[lang]
  const room = rooms.find((r) => r.id === activeRoomId) ?? rooms[0]

  const [chatText, setChatText] = useState('')
  const [chatFile, setChatFile] = useState<{ name: string; preview?: string } | null>(null)
  const [showPayModal, setShowPayModal] = useState(false)
  const [showBuyerSelfie, setShowBuyerSelfie] = useState(false)
  const [deliveryNote, setDeliveryNote] = useState('')
  const [deliveryFile, setDeliveryFile] = useState<{ name: string; preview?: string } | null>(null)
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [showDispute, setShowDispute] = useState(false)
  const [disputeReason, setDisputeReason] = useState('Item did not work or was wrong')
  const [disputeDesc, setDisputeDesc] = useState('')
  const [disputeFile, setDisputeFile] = useState<{ name: string; preview?: string } | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  if (!room) {
    return (
      <section className="section">
        <div className="container">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>← Back to Rooms</button>
        </div>
      </section>
    )
  }

  if (!canAccessRoom(room)) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 560, textAlign: 'center' }}>
          <div className="card card-pad" style={{ display: 'grid', gap: 14, justifyItems: 'center', padding: '40px 26px' }}>
            <div className="icon-box" style={{ background: 'var(--danger-50)', borderColor: '#fecaca', color: 'var(--danger-600)', width: 56, height: 56, borderRadius: 16, margin: 0 }}>
              <Lock size={26} />
            </div>
            <h1 style={{ fontSize: '1.45rem' }}>This Room Is Private</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Room <strong className="mono">{room.id}</strong> is locked. Only the Buyer and Seller can view it.
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>Back to Rooms</button>
          </div>
        </div>
      </section>
    )
  }

  const isSeller = isAuthenticated && user.id === room.sellerId
  const isBuyer = isAuthenticated && user.id === room.buyerId
  const isAdmin = isAuthenticated && user.role === 'admin'
  const canJoinAsBuyer = isAuthenticated && !room.buyerId && user.id !== room.sellerId && !isAdmin && room.status === 'proposal_draft'
  const roleLabel = isSeller ? 'Seller (You)' : isBuyer ? 'Buyer (You)' : isAdmin ? 'Admin View' : canJoinAsBuyer ? 'Buyer (Join & Lock)' : 'Guest'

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

  // 6-hour blur reveal countdown calculation
  const isRevealed = Boolean(room.deliveryRevealedAt)
  const windowMs = (room.inspectionWindowHours ?? 6) * 60 * 60 * 1000
  const remainingMs = room.deliveryRevealedAt ? room.deliveryRevealedAt + windowMs - nowMs : windowMs
  const windowExpired = isRevealed && remainingMs <= 0

  // Real-time typing indicator
  const otherTyping =
    room.typingUser &&
    room.typingUser !== user.name &&
    room.typingAt &&
    nowMs - room.typingAt < 3200

  const handleCopyId = () => {
    void navigator.clipboard?.writeText(room.id).catch(() => undefined)
    showToast(`Copied Room ID: ${room.id}`)
  }

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatText.trim() && !chatFile) return
    sendRoomMessage(room.id, chatText, chatFile ?? undefined)
    setChatText('')
    setChatFile(null)
  }

  const handleDeliver = (e: React.FormEvent) => {
    e.preventDefault()
    submitDeliveryProof(
      room.id,
      deliveryNote.trim() || 'Item sent as promised.',
      deliveryFile?.name ?? 'delivery-proof.png',
      deliveryFile?.preview,
    )
    setDeliveryNote('')
    setDeliveryFile(null)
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
          submittedByRole: isSeller ? 'seller' : 'buyer',
          submittedByName: user.name,
          label: isSeller ? 'Seller Proof' : 'Buyer Claim Proof',
          fileName: disputeFile?.name ?? 'proof-screenshot.png',
          previewUrl: disputeFile?.preview,
          type: 'screenshot',
          note: disputeDesc.trim(),
        },
      ],
    })
    setShowDispute(false)
    setDisputeDesc('')
    setDisputeFile(null)
  }

  return (
    <section className="section" style={{ paddingTop: 28 }}>
      <div className="container">
        <div className="room-top-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('rooms')}>
              <ArrowLeft size={16} /> Rooms
            </button>
            <button type="button" className="room-code-pill mono" onClick={handleCopyId}>
              {room.id} <Copy size={13} />
            </button>
            <span className={`pill ${isSeller ? 'pill-gold' : isBuyer ? 'pill-green' : 'pill-neutral'}`}>
              {roleLabel}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>Deal Price</span>
            <strong className="price">{formatBDT(room.price)}</strong>
          </div>
        </div>

        <div className="room-stepper">
          {STEPS.map((s, idx) => (
            <div key={s.key} className={`room-step ${idx <= currentPos ? 'done' : ''} ${idx === currentPos ? 'current' : ''}`}>
              <span>{idx < currentPos ? '✓' : idx + 1}</span>
              <small>{s.label}</small>
            </div>
          ))}
        </div>

        {(room.status === 'escrow_funded' || room.status === 'delivered' || room.status === 'disputed') && (
          <div className={`trustpay-banner ${room.status === 'disputed' ? 'is-frozen' : ''}`}>
            <div className="trustpay-shield-icon"><ShieldCheck size={30} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <h3>
                  {room.status === 'disputed' ? 'TrustPay Froze the Money!' : 'Money Received by TrustPay ✓'}
                </h3>
                <span className="pill pill-green mono" style={{ fontSize: '0.72rem' }}>
                  {room.paymentMethod ?? 'bKash'} · {room.paymentRef ?? 'TP-SAFE'}
                </span>
              </div>
              <p>
                {room.status === 'disputed'
                  ? `${formatBDT(room.price)} is frozen inside TrustPay until Admin reviews both sides' proof.`
                  : `${formatBDT(room.price)} is safe inside TrustPay. Seller only gets paid after the 6-hour check or buyer confirmation.`}
              </p>
            </div>
          </div>
        )}

        <div className="room-grid">
          <div style={{ display: 'grid', gap: 18 }}>
            <div className="card card-pad" style={{ display: 'grid', gap: 16 }}>
              <div>
                <span className="pill pill-neutral" style={{ marginBottom: 8 }}>{template.name}</span>
                <h1 style={{ fontSize: '1.35rem', marginBottom: 4 }}>{room.title}</h1>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Seller: <strong>{room.sellerName}</strong> · Buyer: <strong>{room.buyerName ?? 'Waiting'}</strong>
                </div>
              </div>

              <div className="proposal-fields-grid">
                {room.proposalFields.map((f) => (
                  <div key={f.key} className="proposal-field-box">
                    <span>{f.label}</span>
                    <strong className={f.maskedUntilLocked ? 'mono' : ''}>
                      {f.maskedUntilLocked && !isLockedOrLater ? '•••• Hidden until locked' : f.value}
                    </strong>
                  </div>
                ))}
              </div>

              {/* STAGE 1: LOCK DEAL (with private Buyer selfie!) */}
              {room.status === 'proposal_draft' && (
                <div className="role-action-box">
                  {isBuyer || canJoinAsBuyer ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.86rem' }}>Lock this deal with a quick private selfie so nobody else can enter.</span>
                      <button type="button" className="btn btn-primary" onClick={() => setShowBuyerSelfie(true)}>
                        <Lock size={16} /> Lock Deal (Buyer)
                      </button>
                    </div>
                  ) : (
                    <div className="role-wait-note">
                      <Lock size={15} />
                      <span>{isSeller ? 'Waiting for a Buyer to join & lock this deal.' : 'Login as a Buyer to lock this deal.'}</span>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 2: PAY TRUSTPAY */}
              {room.status === 'proposal_locked' && (
                <div className="role-action-box">
                  {isBuyer ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.86rem' }}>Pay <strong>{formatBDT(room.price)}</strong> into TrustPay (demo bKash / SSLCommerz).</span>
                      <button type="button" className="btn btn-primary" onClick={() => setShowPayModal(true)}>
                        <ShieldCheck size={16} /> Pay {formatBDT(room.price)} with TrustPay
                      </button>
                    </div>
                  ) : (
                    <div className="role-wait-note">
                      <ShieldCheck size={15} />
                      <span>Waiting for Buyer ({room.buyerName}) to pay TrustPay.</span>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 3: SELLER SENDS PROOF */}
              {room.status === 'escrow_funded' && (
                <div className="role-action-box">
                  {isSeller ? (
                    <form onSubmit={handleDeliver} style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--green-900)' }}>TrustPay received money! Send item &amp; proof</strong>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setDeliveryNote('Sent official PDF ticket & QR code.'); setDeliveryFile({ name: 'ticket-proof.png' }) }}>
                          <Sparkles size={13} /> Fill Sample Proof
                        </button>
                      </div>
                      <input className="input" placeholder="Write what you sent..." value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} required />
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <label className="attach-btn">
                          <Paperclip size={15} />
                          <span>{deliveryFile ? deliveryFile.name : 'Attach Proof File'}</span>
                          <input type="file" accept="image/*,.pdf,.mp4" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setDeliveryFile) }} />
                        </label>
                        <button type="submit" className="btn btn-gold btn-sm"><FileUp size={15} /> Send Item &amp; Proof</button>
                      </div>
                    </form>
                  ) : (
                    <div className="role-wait-note">
                      <FileUp size={15} />
                      <span>Waiting for Seller ({room.sellerName}) to send item &amp; proof.</span>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 4: BLURRED REVEAL + 6-HOUR COUNTDOWN */}
              {room.status === 'delivered' && (
                <div style={{ display: 'grid', gap: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  {/* Blur Screen Until Buyer Clicks Reveal */}
                  <div className={`blur-delivery-box ${isRevealed || isSeller || isAdmin ? 'revealed' : ''}`}>
                    <div className="blur-delivery-content">
                      <strong style={{ fontSize: '0.86rem', color: 'var(--green-900)' }}>Delivered Item &amp; Proof</strong>
                      <p style={{ fontSize: '0.86rem', margin: '4px 0 8px' }}>{room.deliveryNote}</p>
                      {room.deliveryProofPreview && (
                        <img src={room.deliveryProofPreview} alt="Proof" style={{ maxWidth: 260, borderRadius: 10, border: '1px solid var(--border)' }} />
                      )}
                      {room.deliveryProofFile && (
                        <span className="pill pill-neutral mono" style={{ fontSize: '0.72rem' }}>
                          <Paperclip size={12} /> {room.deliveryProofFile}
                        </span>
                      )}
                    </div>

                    {!isRevealed && isBuyer && (
                      <div className="blur-overlay">
                        <Eye size={28} color="#fff" />
                        <p>{t.revealNote}</p>
                        <button type="button" className="btn btn-primary" onClick={() => revealDelivery(room.id)}>
                          <Eye size={16} /> {t.revealItem}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Active 6-Hour Countdown Banner */}
                  {isRevealed && (
                    <div className={`timer-bar ${windowExpired ? 'expired' : ''}`}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={18} />
                        <strong>
                          {windowExpired
                            ? '6-Hour Window Expired — Auto-releasing payout to Seller'
                            : `Inspection Time Left: ${formatRemaining(remainingMs)}`}
                        </strong>
                      </div>
                      {!windowExpired && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => fastForwardInspectionExpiry(room.id)}>
                          Demo: Skip 6h
                        </button>
                      )}
                    </div>
                  )}

                  {isBuyer && isRevealed && (
                    <>
                      <div style={{ display: 'grid', gap: 8 }}>
                        {room.checklist.map((item) => (
                          <label key={item.id} className={`chk-row ${item.checked ? 'is-checked' : ''}`}>
                            <input type="checkbox" checked={item.checked} onChange={() => toggleChecklistItem(room.id, item.id)} />
                            <span>{item.label}</span>
                          </label>
                        ))}
                      </div>

                      <div style={{ display: 'grid', gap: 8, padding: 12, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Rate Seller</span>
                          <div style={{ display: 'flex', gap: 2 }}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <button key={n} type="button" onClick={() => setRating(n)} style={{ background: 'none', border: 'none', padding: 2 }}>
                                <Star size={18} color="#D97706" fill={n <= rating ? '#F59E0B' : 'none'} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <input className="input" placeholder="Short review comment..." value={reviewText} onChange={(e) => setReviewText(e.target.value)} />
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowDispute((v) => !v)}>
                          <AlertTriangle size={15} /> {t.reportProblem}
                        </button>
                        <button type="button" className="btn btn-primary" disabled={!allChecked} onClick={() => confirmAndRelease(room.id, rating, reviewText)}>
                          <CheckCircle2 size={16} /> {t.confirmPay}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* COMPLETED — Permanent History: Late Review OR Complaint (10–15 days later!) */}
              {room.status === 'completed' && (
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--green-50)', border: '1px solid var(--green-200)', display: 'grid', gap: 10 }}>
                  <div style={{ fontWeight: 700, color: 'var(--green-900)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CheckCircle2 size={17} /> Deal Done — Saved Permanently (Never Deleted)
                  </div>
                  {room.buyerRating && (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Current rating: <strong style={{ color: 'var(--gold-700)' }}>{'★'.repeat(room.buyerRating)}</strong> {room.buyerReviewComment}
                    </div>
                  )}
                  {(isBuyer || isSeller) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {isBuyer && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateLateReview(room.id, 4, 'Updated review after using item.')}>
                          Update Review
                        </button>
                      )}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowDispute((v) => !v)}>
                        <AlertTriangle size={14} /> Late Complaint (e.g. 10–15 days later)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* DISPUTE / COMPLAINT FORM (Only Buyer or Seller of this deal!) */}
              {showDispute && (isBuyer || isSeller) && (
                <form onSubmit={handleOpenDispute} style={{ padding: 14, borderRadius: 12, background: 'var(--danger-50)', border: '1px solid #fecaca', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--danger-700)' }}>File Complaint (Sent to Admin)</strong>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setDisputeReason('Item stopped working after delivery'); setDisputeDesc('I found an issue after opening/using it. Screenshot attached.'); setDisputeFile({ name: 'late-proof.png' }) }}>
                      Fill Sample
                    </button>
                  </div>
                  <input className="input" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
                  <textarea className="textarea" placeholder="Explain the problem..." value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} required />
                  <label className="attach-btn">
                    <Paperclip size={15} />
                    <span>{disputeFile ? disputeFile.name : 'Attach Proof'}</span>
                    <input type="file" accept="image/*,video/*,.pdf" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setDisputeFile) }} />
                  </label>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDispute(false)}>Cancel</button>
                    <button type="submit" className="btn btn-danger btn-sm">Submit Complaint</button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: Reliability Score + Instant Chat with Typing Indicator */}
          <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
            <ReliabilityCard profile={sellerProfile} compact />

            <div className="card chat-card">
              <div className="chat-head">
                <strong style={{ fontSize: '0.92rem' }}>Live Room Chat</strong>
                <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <VerifiedBadge size={12} /> Instant Sync
                </span>
              </div>

              <div className="chat-messages">
                {room.messages.map((m) => (
                  <div key={m.id} className={`chat-msg role-${m.senderRole}`}>
                    {m.senderRole !== 'system' && (
                      <div className="chat-msg-meta"><strong>{m.senderName}</strong> · {m.timestamp}</div>
                    )}
                    <div className="chat-msg-bubble">
                      {m.text}
                      {m.attachmentPreview && <img src={m.attachmentPreview} alt={m.attachmentName} style={{ marginTop: 6, maxWidth: '100%', maxHeight: 140, borderRadius: 8 }} />}
                      {m.attachmentName && !m.attachmentPreview && (
                        <div className="mono" style={{ marginTop: 5, fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Paperclip size={11} /> {m.attachmentName}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {otherTyping && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--green-700)', fontStyle: 'italic' }}>
                    {room.typingUser} is typing...
                  </div>
                )}
              </div>

              {chatFile && (
                <div style={{ padding: '6px 12px', background: 'var(--green-50)', borderTop: '1px solid var(--green-200)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem' }}>
                  <span className="mono"><Paperclip size={12} /> {chatFile.name}</span>
                  <button type="button" onClick={() => setChatFile(null)} style={{ background: 'none', border: 'none' }}><X size={14} /></button>
                </div>
              )}

              <form onSubmit={handleSendChat} className="chat-input-bar">
                <label className="btn btn-secondary btn-sm" style={{ padding: '0 10px' }} title="Attach file">
                  <Paperclip size={15} />
                  <input type="file" accept="image/*,.pdf,.mp4" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setChatFile) }} />
                </label>
                <input
                  className="input"
                  placeholder="Type a message..."
                  value={chatText}
                  onChange={(e) => {
                    setChatText(e.target.value)
                    signalTyping(room.id)
                  }}
                />
                <button type="submit" className="btn btn-primary btn-sm" aria-label="Send"><Send size={15} /></button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {showPayModal && (
        <TrustPayModal
          amount={room.price}
          roomTitle={room.title}
          onClose={() => setShowPayModal(false)}
          onSuccess={(method, ref) => fundEscrow(room.id, method, ref)}
        />
      )}

      {showBuyerSelfie && (
        <DealSelfieModal
          role="buyer"
          userName={user.name}
          onCancel={() => setShowBuyerSelfie(false)}
          onCaptured={(dataUrl) => {
            setShowBuyerSelfie(false)
            acceptAndLockProposal(room.id, dataUrl)
          }}
        />
      )}
    </section>
  )
}
