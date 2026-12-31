import {
  CheckCircle2,
  FileImage,
  FileText,
  Film,
  Paperclip,
  Plus,
  Scale,
  Sparkles,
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
  const [evFile, setEvFile] = useState<{ name: string; preview?: string } | null>(null)
  const [evNote, setEvNote] = useState('')

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.type.startsWith('image/') && f.size < 1.5 * 1024 * 1024) {
      const reader = new FileReader()
      reader.onload = () => setEvFile({ name: f.name, preview: String(reader.result) })
      reader.readAsDataURL(f)
    } else {
      setEvFile({ name: f.name })
    }
  }

  const handleAdd = (e: React.FormEvent, disputeId: string) => {
    e.preventDefault()
    if (!evLabel.trim() || !evNote.trim()) return
    const name = evFile?.name ?? 'proof-file.png'
    addDisputeEvidence(disputeId, {
      submittedByRole: evRole,
      submittedByName: user.name === 'Guest Visitor' ? (evRole === 'seller' ? 'Seller' : 'Buyer') : user.name,
      label: evLabel.trim(),
      fileName: name,
      previewUrl: evFile?.preview,
      type: name.endsWith('.mp4') ? 'video' : name.endsWith('.pdf') ? 'receipt' : 'screenshot',
      note: evNote.trim(),
    })
    setSelectedId(null)
    setEvLabel('')
    setEvNote('')
    setEvFile(null)
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 1080 }}>
        <div style={{ marginBottom: 24 }}>
          <span className="eyebrow"><Scale size={14} /> Problem &amp; Proof Center</span>
          <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 6 }}>
            Both Sides Show Proof
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: 660 }}>
            If something goes wrong, the Buyer shows proof and the Seller shows delivery proof. TrustPay keeps the money frozen until Admin decides fairly.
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
                    {dsp.status === 'resolved' ? dsp.resolution.replace('_', ' ') : 'Money Frozen'}
                  </span>
                </div>
              </div>

              <div className="grid-2" style={{ gap: 14 }}>
                <div className="evidence-col">
                  <div className="evidence-col-head buyer">Buyer Proof ({dsp.buyerName}) · {dsp.buyerEvidence.length}</div>
                  {dsp.buyerEvidence.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nothing uploaded yet.</span>
                  ) : (
                    dsp.buyerEvidence.map((ev) => (
                      <div key={ev.id} className="evidence-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.82rem' }}>
                          {evidenceIcon(ev.type)} {ev.label}
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>{ev.note}</div>
                        {ev.previewUrl && <img src={ev.previewUrl} alt={ev.label} style={{ maxWidth: 200, borderRadius: 8, marginTop: 4 }} />}
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{ev.fileName}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="evidence-col">
                  <div className="evidence-col-head seller">Seller Proof ({dsp.sellerName}) · {dsp.sellerEvidence.length}</div>
                  {dsp.sellerEvidence.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Nothing uploaded yet.</span>
                  ) : (
                    dsp.sellerEvidence.map((ev) => (
                      <div key={ev.id} className="evidence-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.82rem' }}>
                          {evidenceIcon(ev.type)} {ev.label}
                        </div>
                        <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>{ev.note}</div>
                        {ev.previewUrl && <img src={ev.previewUrl} alt={ev.label} style={{ maxWidth: 200, borderRadius: 8, marginTop: 4 }} />}
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{ev.fileName}</span>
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
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => openRoom(dsp.roomId)}>Open Room</button>
                {dsp.status !== 'resolved' && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedId(selectedId === dsp.id ? null : dsp.id)}>
                    <Plus size={14} /> Add Proof File
                  </button>
                )}
              </div>

              {selectedId === dsp.id && (
                <form onSubmit={(e) => handleAdd(e, dsp.id)} style={{ padding: 14, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <strong style={{ fontSize: '0.86rem' }}>Attach New Proof</strong>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEvLabel('Official Delivery Screenshot')
                        setEvNote('Screenshot proves item was sent on time to buyer email.')
                        setEvFile({ name: 'sent-confirmation.png' })
                      }}
                    >
                      <Sparkles size={13} /> Fill Sample Proof
                    </button>
                  </div>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <select className="select" value={evRole} onChange={(e) => setEvRole(e.target.value as 'buyer' | 'seller')}>
                      <option value="seller">As Seller</option>
                      <option value="buyer">As Buyer</option>
                    </select>
                    <input className="input" placeholder="Short title" value={evLabel} onChange={(e) => setEvLabel(e.target.value)} required />
                  </div>
                  <input className="input" placeholder="Write a simple note..." value={evNote} onChange={(e) => setEvNote(e.target.value)} required />
                  <label className="attach-btn">
                    <Paperclip size={15} />
                    <span>{evFile ? evFile.name : 'Choose File / Screenshot / Video'}</span>
                    <input type="file" accept="image/*,video/*,.pdf" style={{ display: 'none' }} onChange={handleFile} />
                  </label>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }}>Save Proof</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
