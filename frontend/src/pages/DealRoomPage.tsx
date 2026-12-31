import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileUp,
  Lock,
  Loader2,
  Paperclip,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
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
import { useActionBusy } from '../hooks/useActionBusy'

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
  if (status === 'delivered' || status === 'disputed' || status === 'held') return 3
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
    saveBuyerEntrySelfie,
    acceptAndLockProposal,
    fundEscrow,
    submitDeliveryProof,
    revealDelivery,
    autoCloseExpiredRoom,
    fastForwardInspectionExpiry,
    toggleChecklistItem,
    confirmAndRelease,
    sendRoomMessage,
    signalTyping,
    sendRoomInvite,
    submitRoomDispute,
  } = useApp()

  const t = COPY[lang]
  const room = rooms.find((r) => r.id === activeRoomId) ?? rooms[0]

  const [chatText, setChatText] = useState('')
  const [chatFile, setChatFile] = useState<{ name: string; preview?: string } | null>(null)
  const [showPayModal, setShowPayModal] = useState(false)
  const [deliveryNote, setDeliveryNote] = useState('')
  const [deliveryFile, setDeliveryFile] = useState<{ name: string; preview?: string } | null>(null)
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [showDispute, setShowDispute] = useState(false)
  const { isBusy, run } = useActionBusy()
  const [disputeReason, setDisputeReason] = useState('Item did not work or was wrong')
  const [disputeDesc, setDisputeDesc] = useState('')
  const [disputeFile, setDisputeFile] = useState<{ name: string; preview?: string } | null>(null)
  const [inviteQuery, setInviteQuery] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())

  // Real-time 1s clock + automatic permanent close once 6-hour timer expires!
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const isRevealed = Boolean(room?.deliveryRevealedAt)
  const windowMs = (room?.inspectionWindowHours ?? 6) * 60 * 60 * 1000
  const remainingMs = room?.deliveryRevealedAt ? room.deliveryRevealedAt + windowMs - nowMs : windowMs

  useEffect(() => {
    if (room && room.status === 'delivered' && isRevealed && remainingMs <= 0) {
      autoCloseExpiredRoom(room.id)
    }
  }, [room, isRevealed, remainingMs, autoCloseExpiredRoom])

  if (!room) {
    return (
      <section className="section">
        <div className="container">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>← Back</button>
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
            <h1 style={{ fontSize: '1.45rem' }}>Private Room Locked</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Room <strong className="mono">{room.id}</strong> is strictly private.
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>Back to Rooms</button>
          </div>
        </div>
      </section>
    )
  }

  const isSeller = isAuthenticated && user.id === room.sellerId
  const isAdmin = isAuthenticated && user.role === 'admin'
  const buyerSelfieDone = Boolean(
    room.hasBuyerSelfie ||
      room.buyerSelfie ||
      (room.buyerId && room.buyerId === user.id),
  )
  const isBuyer = isAuthenticated && !isSeller && !isAdmin && (user.id === room.buyerId || buyerSelfieDone)
  const alreadyClaimedByAnotherBuyer =
    isAuthenticated && !isSeller && !isAdmin && Boolean(room.buyerId && room.buyerId !== user.id)

  if (alreadyClaimedByAnotherBuyer) {
    return (
      <section className="section">
        <div className="container" style={{ maxWidth: 560, textAlign: 'center' }}>
          <div className="card card-pad" style={{ display: 'grid', gap: 14, justifyItems: 'center', padding: '40px 26px' }}>
            <div className="icon-box" style={{ background: 'var(--danger-50)', borderColor: '#fecaca', color: 'var(--danger-600)', width: 56, height: 56, borderRadius: 16, margin: 0 }}>
              <Lock size={26} />
            </div>
            <h1 style={{ fontSize: '1.45rem' }}>Room Already Claimed</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Another verified buyer has already entered Deal Room <strong className="mono">{room.id}</strong>.
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('rooms')}>Back to Rooms</button>
          </div>
        </div>
      </section>
    )
  }

  const needsBuyerEntrySelfie =
    isAuthenticated &&
    !isSeller &&
    !isAdmin &&
    !buyerSelfieDone &&
    room.status === 'proposal_draft'

  // REQUIREMENT 1: Buyer MUST capture private selfie BEFORE seeing ANY deal details!
  if (needsBuyerEntrySelfie) {
    return (
      <DealSelfieModal
        role="buyer"
        userName={user.name}
        onCancel={() => navigate('rooms')}
        onCaptured={(dataUrl) => saveBuyerEntrySelfie(room.id, dataUrl)}
      />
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
  const durationExpired = Boolean(room.validUntilMs && nowMs > room.validUntilMs)
  const canComplain = (isBuyer || isSeller) && !room.autoReleased && !durationExpired && room.status !== 'held'
  const inviteCandidates = accounts.filter(
    (a) =>
      a.role !== 'admin' &&
      a.id !== user.id &&
      a.accountState !== 'frozen' &&
      inviteQuery.trim() &&
      (a.username.toLowerCase().includes(inviteQuery.toLowerCase().replace(/^@/, '')) ||
        a.id.toLowerCase().includes(inviteQuery.toLowerCase())),
  )

  const otherTyping =
    room.typingUser && room.typingUser !== user.name && room.typingAt && nowMs - room.typingAt < 3200

  const handleCopyId = () => {
    void navigator.clipboard?.writeText(room.id).catch(() => undefined)
    showToast(`Copied Room ID: ${room.id}`)
  }

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatText.trim() && !chatFile) return
    const text = chatText
    const file = chatFile
    await run('chat', async () => {
      await sendRoomMessage(room.id, text, file ?? undefined)
      setChatText('')
      setChatFile(null)
    })
  }

  const handleDeliver = async (e: React.FormEvent) => {
    e.preventDefault()
    await run('deliver', async () => {
      await submitDeliveryProof(
        room.id,
        deliveryNote.trim() || 'Item sent as promised.',
        deliveryFile?.name ?? 'delivery-proof.png',
        deliveryFile?.preview,
      )
      setDeliveryNote('')
      setDeliveryFile(null)
    })
  }

  const handleOpenDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeDesc.trim()) return
    await run('dispute', async () => {
      const res = await submitRoomDispute({
        roomId: room.id,
        reason: disputeReason,
        description: disputeDesc.trim(),
        evidence: [
          {
            submittedByRole: isSeller ? 'seller' : 'buyer',
            submittedByName: user.name,
            label: isSeller ? 'Seller Proof' : 'Buyer Proof',
            fileName: disputeFile?.name ?? 'proof-screenshot.png',
            previewUrl: disputeFile?.preview,
            type: 'screenshot',
            note: disputeDesc.trim(),
          },
        ],
      })
      if (res.ok) {
        setShowDispute(false)
        setDisputeDesc('')
        setDisputeFile(null)
      }
    })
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
              {isSeller ? 'Seller (You)' : isBuyer ? 'Buyer (You)' : 'Admin View'}
            </span>
            <span className="pill pill-neutral">Valid: {room.durationDays} days</span>
          </div>
          <strong className="price">{formatBDT(room.price)}</strong>
        </div>

        <div className="room-stepper">
          {STEPS.map((s, idx) => (
            <div key={s.key} className={`room-step ${idx <= currentPos ? 'done' : ''} ${idx === currentPos ? 'current' : ''}`}>
              <span>{idx < currentPos ? '✓' : idx + 1}</span>
              <small>{s.label}</small>
            </div>
          ))}
        </div>

        {/* Account Frozen Hold Banner */}
        {room.status === 'held' && (
          <div className="trustpay-banner is-frozen">
            <div className="trustpay-shield-icon"><Lock size={28} /></div>
            <div>
              <h3>Deal On Hold — Account Frozen</h3>
              <p>{room.closedReason}</p>
            </div>
          </div>
        )}

        {/* TrustPay Shield Banner */}
        {(room.status === 'escrow_funded' || room.status === 'delivered' || room.status === 'disputed') && (
          <div className={`trustpay-banner ${room.status === 'disputed' ? 'is-frozen' : ''}`}>
            <div className="trustpay-shield-icon"><ShieldCheck size={30} /></div>
            <div>
              <h3>{room.status === 'disputed' ? 'TrustPay Froze the Money!' : 'Money Received by TrustPay ✓'}</h3>
              <p>
                {formatBDT(room.price)} ({room.paymentMethod ?? 'bKash'} · {room.paymentRef ?? 'TP-SAFE'}) is protected until verification completes.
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

              {/* Seller Invite by @username / Profile ID */}
              {isSeller && room.status === 'proposal_draft' && (
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)', display: 'grid', gap: 8 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <UserPlus size={14} color="var(--green-700)" /> Invite Buyer by @username or Profile ID
                  </div>
                  <input className="input mono" placeholder="Type e.g. @mehedi or USR-B01" value={inviteQuery} onChange={(e) => setInviteQuery(e.target.value)} />
                  {inviteCandidates.map((cand) => (
                    <div key={cand.id} className="mini-row">
                      <span style={{ fontSize: '0.82rem' }}><strong>{cand.name}</strong> (@{cand.username} · {cand.id})</span>
                      <button type="button" className="btn btn-primary btn-sm" disabled={isBusy(`inv-${cand.id}`)} onClick={() => void run(`inv-${cand.id}`, async () => { await sendRoomInvite(room.id, cand.id); setInviteQuery('') })}>
                        {isBusy(`inv-${cand.id}`) && <Loader2 size={13} className="spin-icon" />}
                        Invite
                      </button>
                    </div>
                  ))}
                </div>
              )}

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

              {/* STAGE 1 */}
              {room.status === 'proposal_draft' && (
                <div className="role-action-box">
                  {isBuyer ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.86rem' }}>Happy with these terms? Lock the room permanently.</span>
                      <button type="button" className="btn btn-primary" disabled={isBusy('lock')} onClick={() => void run('lock', () => acceptAndLockProposal(room.id))}>
                        {isBusy('lock') ? <Loader2 size={16} className="spin-icon" /> : <Lock size={16} />} Lock Deal (Buyer)
                      </button>
                    </div>
                  ) : (
                    <div className="role-wait-note"><Lock size={15} /><span>Waiting for Buyer to lock this deal.</span></div>
                  )}
                </div>
              )}

              {/* STAGE 2 */}
              {room.status === 'proposal_locked' && (
                <div className="role-action-box">
                  {isBuyer ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: '0.86rem' }}>Pay <strong>{formatBDT(room.price)}</strong> to TrustPay (bKash / SSLCommerz demo).</span>
                      <button type="button" className="btn btn-primary" onClick={() => setShowPayModal(true)}>
                        <ShieldCheck size={16} /> Pay {formatBDT(room.price)} with TrustPay
                      </button>
                    </div>
                  ) : (
                    <div className="role-wait-note"><ShieldCheck size={15} /><span>Waiting for Buyer to pay TrustPay.</span></div>
                  )}
                </div>
              )}

              {/* STAGE 3 */}
              {room.status === 'escrow_funded' && (
                <div className="role-action-box">
                  {isSeller ? (
                    <form onSubmit={handleDeliver} style={{ display: 'grid', gap: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <strong style={{ fontSize: '0.9rem' }}>Send Item &amp; Proof</strong>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setDeliveryNote('Official PDF ticket sent. Code: TKT-8824.'); setDeliveryFile({ name: 'ticket-proof.png' }) }}>
                          <Sparkles size={13} /> Fill Sample Proof
                        </button>
                      </div>
                      <input className="input" placeholder="Delivery note / secret key..." value={deliveryNote} onChange={(e) => setDeliveryNote(e.target.value)} required />
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <label className="attach-btn">
                          <Paperclip size={15} />
                          <span>{deliveryFile ? deliveryFile.name : 'Attach Proof'}</span>
                          <input type="file" accept="image/*,.pdf,.mp4" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setDeliveryFile) }} />
                        </label>
                        <button type="submit" className="btn btn-gold btn-sm" disabled={isBusy('deliver')}>
                          {isBusy('deliver') ? <Loader2 size={15} className="spin-icon" /> : <FileUp size={15} />}
                          {isBusy('deliver') ? 'Sending...' : 'Send Delivery'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="role-wait-note"><FileUp size={15} /><span>Waiting for Seller to deliver item.</span></div>
                  )}
                </div>
              )}

              {/* STAGE 4: ANTI-TAMPER BLUR (Data NOT in DOM until Buyer clicks Reveal!) */}
              {room.status === 'delivered' && (
                <div style={{ display: 'grid', gap: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                  {isRevealed || isSeller || isAdmin ? (
                    <div className="card card-pad" style={{ background: 'var(--bg-soft)' }}>
                      <strong style={{ fontSize: '0.86rem', color: 'var(--green-900)' }}>Delivered Item &amp; Proof</strong>
                      <p style={{ fontSize: '0.88rem', margin: '6px 0' }}>{room.deliveryNote}</p>
                      {room.deliveryProofPreview && <img src={room.deliveryProofPreview} alt="Proof" style={{ maxWidth: 260, borderRadius: 10 }} />}
                      {room.deliveryProofFile && <span className="pill pill-neutral mono" style={{ fontSize: '0.72rem' }}><Paperclip size={12} /> {room.deliveryProofFile}</span>}
                    </div>
                  ) : (
                    <div className="sealed-vault-box">
                      <Lock size={30} color="#fff" />
                      <strong>Delivery Sealed for Protection</strong>
                      <p>{t.revealNote}</p>
                      <button type="button" className="btn btn-primary" disabled={isBusy('reveal')} onClick={() => void run('reveal', () => revealDelivery(room.id))}>
                        {isBusy('reveal') ? <Loader2 size={16} className="spin-icon" /> : <Eye size={16} />} {t.revealItem}
                      </button>
                    </div>
                  )}

                  {isRevealed && (
                    <div className={`timer-bar ${remainingMs <= 0 ? 'expired' : ''}`}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={18} />
                        <strong>6-Hour Check Timer: {formatRemaining(remainingMs)}</strong>
                      </div>
                      <button type="button" className="btn btn-secondary btn-sm" disabled={isBusy('expire')} onClick={() => void run('expire', () => fastForwardInspectionExpiry(room.id))}>
                        {isBusy('expire') && <Loader2 size={13} className="spin-icon" />}
                        Demo: Expire 6h Now
                      </button>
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
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 2 }}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" onClick={() => setRating(n)} style={{ background: 'none', border: 'none', padding: 2 }}>
                              <Star size={18} color="#D97706" fill={n <= rating ? '#F59E0B' : 'none'} />
                            </button>
                          ))}
                        </div>
                        <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="Short review..." value={reviewText} onChange={(e) => setReviewText(e.target.value)} />
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setShowDispute((v) => !v)}>
                          <AlertTriangle size={15} /> {t.reportProblem}
                        </button>
                        <button type="button" className="btn btn-primary" disabled={!allChecked || isBusy('confirm')} onClick={() => void run('confirm', () => confirmAndRelease(room.id, rating, reviewText))}>
                          {isBusy('confirm') ? <Loader2 size={16} className="spin-icon" /> : <CheckCircle2 size={16} />} {t.confirmPay}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* COMPLETED — Explicit closure explanation + Auto-released lock */}
              {room.status === 'completed' && (
                <div style={{ padding: 14, borderRadius: 12, background: 'var(--green-50)', border: '1px solid var(--green-200)', display: 'grid', gap: 8 }}>
                  <div style={{ fontWeight: 700, color: 'var(--green-900)', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CheckCircle2 size={17} />
                    {room.autoReleased
                      ? 'Auto-Released & Permanently Closed'
                      : 'Completed — Seller Paid'}
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    {room.closedReason ?? `Payment of ${formatBDT(room.price)} has been transferred to Seller (${room.sellerName}).`}
                  </p>
                  {durationExpired && (
                    <span className="pill pill-neutral" style={{ justifySelf: 'start' }}>
                      {room.durationDays}-day duration ended — complaints disabled
                    </span>
                  )}
                  {room.autoReleased ? (
                    <span className="pill pill-danger" style={{ justifySelf: 'start' }}>
                      Closed permanently — no further complaints allowed
                    </span>
                  ) : canComplain ? (
                    <button type="button" className="btn btn-danger btn-sm" style={{ justifySelf: 'start' }} onClick={() => setShowDispute((v) => !v)}>
                      <AlertTriangle size={14} /> File Complaint (within {room.durationDays}-day validity)
                    </button>
                  ) : null}
                </div>
              )}

              {showDispute && canComplain && (
                <form onSubmit={handleOpenDispute} style={{ padding: 14, borderRadius: 12, background: 'var(--danger-50)', border: '1px solid #fecaca', display: 'grid', gap: 10 }}>
                  <strong style={{ fontSize: '0.9rem', color: 'var(--danger-700)' }}>File Complaint (Private to Admin)</strong>
                  <input className="input" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
                  <textarea className="textarea" placeholder="Explain clearly..." value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} required />
                  <label className="attach-btn">
                    <Paperclip size={15} />
                    <span>{disputeFile ? disputeFile.name : 'Attach Proof'}</span>
                    <input type="file" accept="image/*,video/*,.pdf" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setDisputeFile) }} />
                  </label>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowDispute(false)}>Cancel</button>
                    <button type="submit" className="btn btn-danger btn-sm" disabled={isBusy('dispute')}>
                      {isBusy('dispute') && <Loader2 size={14} className="spin-icon" />}
                      {isBusy('dispute') ? 'Submitting...' : 'Submit'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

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
                        <div className="mono" style={{ marginTop: 5, fontSize: '0.72rem' }}><Paperclip size={11} /> {m.attachmentName}</div>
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
                <div style={{ padding: '6px 12px', background: 'var(--green-50)', borderTop: '1px solid var(--green-200)', display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                  <span className="mono"><Paperclip size={12} /> {chatFile.name}</span>
                  <button type="button" onClick={() => setChatFile(null)} style={{ background: 'none', border: 'none' }}><X size={14} /></button>
                </div>
              )}
              <form onSubmit={handleSendChat} className="chat-input-bar">
                <label className="btn btn-secondary btn-sm" style={{ padding: '0 10px' }}>
                  <Paperclip size={15} />
                  <input type="file" accept="image/*,.pdf,.mp4" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) readAttachment(f, setChatFile) }} />
                </label>
                <input
                  className="input"
                  placeholder="Type a message..."
                  value={chatText}
                  onChange={(e) => { setChatText(e.target.value); signalTyping(room.id) }}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={isBusy('chat')}>
                  {isBusy('chat') ? <Loader2 size={15} className="spin-icon" /> : <Send size={15} />}
                </button>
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
    </section>
  )
}
