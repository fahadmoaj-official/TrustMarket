import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  FileText,
  Film,
  Paperclip,
  Scale,
  ShieldAlert,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { formatBDT } from '../data/seed'
import type { DisputeEvidence } from '../types'

const REASONS = [
  'Item does not match verified listing / serial mismatch',
  'Counterfeit or damaged product received',
  'Seller failed to dispatch within policy window',
  'Payment or quantity discrepancy',
  'Suspected fraudulent behavior',
]

export function DisputesPage() {
  const { orders, disputes, submitDispute } = useApp()

  const [orderId, setOrderId] = useState(orders[0]?.id ?? '')
  const [reason, setReason] = useState(REASONS[0])
  const [description, setDescription] = useState('')
  const [evidence, setEvidence] = useState<DisputeEvidence[]>([
    { id: 'EV-DEMO-1', name: 'delivery-seal-photo.jpg', type: 'image', size: '1.6 MB' },
  ])

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    const mapped: DisputeEvidence[] = files.map((file, idx) => ({
      id: `EV-${Date.now()}-${idx}`,
      name: file.name,
      type: file.type.startsWith('video')
        ? 'video'
        : file.name.toLowerCase().includes('receipt')
          ? 'receipt'
          : file.type.startsWith('image')
            ? 'image'
            : 'screenshot',
      size: `${Math.max(0.1, file.size / (1024 * 1024)).toFixed(1)} MB`,
    }))
    setEvidence((prev) => [...prev, ...mapped])
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!orderId || !description.trim()) return
    submitDispute({ orderId, reason, description: description.trim(), evidence })
    setDescription('')
  }

  const evidenceIcon = (type: DisputeEvidence['type']) => {
    if (type === 'video') return <Film size={14} />
    if (type === 'receipt') return <FileText size={14} />
    return <FileImage size={14} />
  }

  return (
    <section className="section" style={{ paddingTop: 42 }}>
      <div className="container">
        <div style={{ marginBottom: 28 }}>
          <span className="eyebrow">
            <Scale size={14} /> Fraud Reporting &amp; Dispute Resolution
          </span>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginBottom: 6 }}>
            Report Fraud &amp; Track Disputes
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', maxWidth: 680 }}>
            Every complaint is linked directly to its order and escrow transaction. Submitting a report immediately freezes payment release while our admin investigators review evidence.
          </p>
        </div>

        <div className="grid-2" style={{ alignItems: 'start', gap: 24 }}>
          {/* Submit Report Form */}
          <form onSubmit={handleSubmit} className="card card-pad" style={{ display: 'grid', gap: 15 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="icon-box" style={{ background: 'var(--danger-50)', borderColor: '#fecaca', color: 'var(--danger-600)', marginBottom: 0 }}>
                <ShieldAlert size={20} />
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem' }}>File a Fraud / Dispute Report</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Escrow funds stay frozen until resolution.
                </p>
              </div>
            </div>

            <div className="field">
              <label htmlFor="d-order">Linked Order &amp; Transaction</label>
              <select
                id="d-order"
                className="select"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.id} ({o.transactionId}) — {o.productTitle} · {formatBDT(o.totalAmount)}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="d-reason">Issue Category</label>
              <select
                id="d-reason"
                className="select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="d-desc">Detailed Description</label>
              <textarea
                id="d-desc"
                className="textarea"
                placeholder="Describe what happened, courier condition, serial numbers, or seller messages..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="d-evidence">Supporting Evidence (Images, Screenshots, Videos, Receipts)</label>
              <label
                htmlFor="d-evidence"
                style={{
                  border: '1.5px dashed var(--border-strong)',
                  borderRadius: 12,
                  padding: '14px 16px',
                  background: 'var(--bg-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Paperclip size={16} color="var(--green-700)" />
                <span>Attach photo, screenshot, unboxing video, or payment receipt</span>
                <input
                  id="d-evidence"
                  type="file"
                  multiple
                  accept="image/*,video/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={handleFileAttach}
                />
              </label>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                {evidence.map((ev) => (
                  <span key={ev.id} className="pill pill-neutral" style={{ fontSize: '0.73rem' }}>
                    {evidenceIcon(ev.type)}
                    {ev.name} ({ev.size})
                  </span>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-danger" style={{ justifySelf: 'start' }}>
              <AlertTriangle size={16} /> Submit Report &amp; Freeze Escrow
            </button>
          </form>

          {/* Existing Disputes Tracker */}
          <div style={{ display: 'grid', gap: 16 }}>
            <h2 style={{ fontSize: '1.2rem' }}>Active &amp; Resolved Cases ({disputes.length})</h2>
            {disputes.map((dsp) => (
              <div key={dsp.id} className="card card-pad" style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {dsp.id} · Order {dsp.orderId} · {dsp.transactionId}
                    </div>
                    <h3 style={{ fontSize: '1rem', marginTop: 2 }}>{dsp.productTitle}</h3>
                  </div>
                  <span
                    className={`pill ${
                      dsp.status === 'resolved'
                        ? 'pill-green'
                        : dsp.status === 'investigating'
                          ? 'pill-gold'
                          : 'pill-danger'
                    }`}
                  >
                    {dsp.status === 'resolved'
                      ? `Resolved: ${dsp.resolution.replace('_', ' ')}`
                      : dsp.status === 'investigating'
                        ? 'Under Admin Investigation'
                        : 'Submitted · Escrow Frozen'}
                  </span>
                </div>

                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <strong>{dsp.reason}</strong> — {dsp.description}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {dsp.evidence.map((ev) => (
                    <span key={ev.id} className="pill pill-neutral" style={{ fontSize: '0.72rem' }}>
                      {evidenceIcon(ev.type)} {ev.name}
                    </span>
                  ))}
                </div>

                {dsp.adminNote && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--green-50)',
                      border: '1px solid var(--green-200)',
                      fontSize: '0.82rem',
                      color: 'var(--green-900)',
                      display: 'flex',
                      gap: 7,
                      alignItems: 'flex-start',
                    }}
                  >
                    <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{dsp.adminNote}</span>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-muted)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  <span>Reported by {dsp.reporterName} vs {dsp.againstName}</span>
                  <strong style={{ color: 'var(--text)' }}>{formatBDT(dsp.amount)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
