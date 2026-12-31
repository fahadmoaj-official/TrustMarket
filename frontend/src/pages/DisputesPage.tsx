import {
  CheckCircle2,
  FileImage,
  FileText,
  Film,
  Plus,
  Scale,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'
import type { EvidenceItem } from '../types'

function evidenceIcon(type: EvidenceItem['type']) {
  if (type === 'video') return <Film size={14} />
  if (type === 'receipt' || type === 'document') return <FileText size={14} />
  return <FileImage size={14} />
}

export function DisputesPage() {
  const { disputes, addDisputeEvidence, user, openRoom } = useApp()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [evRole, setEvRole] = useState<'buyer' | 'seller'>('seller')
  const [evLabel, setEvLabel] = useState('')
  const [evFile, setEvFile] = useState('delivery-proof.png')
  const [evNote, setEvNote] = useState('')

  const handleAdd = (e: React.FormEvent, disputeId: string) => {
    e.preventDefault()
    if (!evLabel.trim() || !evNote.trim()) return
    addDisputeEvidence(disputeId, {
      submittedByRole: evRole,
      submittedByName: user.name === 'Guest Visitor' ? (evRole === 'seller' ? 'Seller Party' : 'Buyer Party') : user.name,
      label: evLabel.trim(),
      fileName: evFile.trim() || 'evidence.png',
      type: evFile.endsWith('.mp4') ? 'video' : evFile.endsWith('.pdf') ? 'receipt' : 'screenshot',
      note: evNote.trim(),
    })
    setSelectedId(null)
    setEvLabel('')
    setEvNote('')
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 1080 }}>
        <div style={{ marginBottom: 26 }}>
          <span className="eyebrow">
            <Scale size={14} /> Evidence-Based Dispute Center
          </span>
          <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 6 }}>
            Dual-Party Evidence Review
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: 680 }}>
            Both parties have an equal voice. If a buyer reports an issue, they attach evidence — and the seller submits delivery proof before an admin resolves the escrow hold.
          </p>
        </div>

        <div style={{ display: 'grid', gap: 20 }}>
          {disputes.map((dsp) => (
            <div key={dsp.id} className="card card-pad" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {dsp.id} · Room {dsp.roomId} · {dsp.createdAt}
                  </div>
                  <h2 style={{ fontSize: '1.15rem', marginTop: 2 }}>{dsp.roomTitle}</h2>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    <strong>{dsp.reason}:</strong> {dsp.description}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="price">{formatBDT(dsp.amount)}</div>
                  <span className={`pill ${dsp.status === 'resolved' ? 'pill-green' : 'pill-danger'}`}>
                    {dsp.status === 'resolved' ? dsp.resolution.replace('_', ' ') : 'Escrow Frozen'}
                  </span>
                </div>
              </div>

              {/* Side-by-Side Buyer Evidence vs Seller Delivery Proof */}
              <div className="grid-2" style={{ gap: 14 }}>
                <div className="evidence-col">
                  <div className="evidence-col-head buyer">
                    Buyer Evidence ({dsp.buyerName}) · {dsp.buyerEvidence.length}
                  </div>
                  {dsp.buyerEvidence.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No buyer evidence uploaded yet.</div>
                  ) : (
                    dsp.buyerEvidence.map((ev) => (
                      <div key={ev.id} className="evidence-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.82rem' }}>
                          {evidenceIcon(ev.type)} {ev.label}
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>{ev.note}</div>
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{ev.fileName} · {ev.timestamp}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="evidence-col">
                  <div className="evidence-col-head seller">
                    Seller Delivery Proof ({dsp.sellerName}) · {dsp.sellerEvidence.length}
                  </div>
                  {dsp.sellerEvidence.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No seller proof uploaded yet.</div>
                  ) : (
                    dsp.sellerEvidence.map((ev) => (
                      <div key={ev.id} className="evidence-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.82rem' }}>
                          {evidenceIcon(ev.type)} {ev.label}
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>{ev.note}</div>
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{ev.fileName} · {ev.timestamp}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {dsp.adminNote && (
                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--green-50)', border: '1px solid var(--green-200)', fontSize: '0.82rem', color: 'var(--green-900)', display: 'flex', gap: 7 }}>
                  <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{dsp.adminNote}</span>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => openRoom(dsp.roomId)}>
                  View Room
                </button>
                {dsp.status !== 'resolved' && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedId(selectedId === dsp.id ? null : dsp.id)}
                  >
                    <Plus size={14} /> Add Evidence / Delivery Proof
                  </button>
                )}
              </div>

              {selectedId === dsp.id && (
                <form onSubmit={(e) => handleAdd(e, dsp.id)} style={{ padding: 14, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <select className="select" value={evRole} onChange={(e) => setEvRole(e.target.value as 'buyer' | 'seller')}>
                      <option value="seller">Submit as Seller (Delivery Proof)</option>
                      <option value="buyer">Submit as Buyer (Claim Evidence)</option>
                    </select>
                    <input className="input" placeholder="Evidence title (e.g. Official Dispatch Log)" value={evLabel} onChange={(e) => setEvLabel(e.target.value)} required />
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <input className="input mono" placeholder="File name (.png, .mp4, .pdf)" value={evFile} onChange={(e) => setEvFile(e.target.value)} />
                    <input className="input" placeholder="Short explanation..." value={evNote} onChange={(e) => setEvNote(e.target.value)} required />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>
                    Attach Evidence
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
