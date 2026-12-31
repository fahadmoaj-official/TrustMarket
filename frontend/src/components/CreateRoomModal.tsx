import { KeyRound, Plus, Sparkles, Ticket, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES } from '../data/seed'
import type { DealCategory } from '../types'
import { DealSelfieModal } from './DealSelfieModal'

interface CreateRoomModalProps {
  onClose: () => void
  stayInDashboard?: boolean
}

export function CreateRoomModal({ onClose, stayInDashboard = false }: CreateRoomModalProps) {
  const { createDealRoom, user } = useApp()
  const [category, setCategory] = useState<DealCategory>('tickets')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [durationDays, setDurationDays] = useState('3')
  const [deliveryWindow, setDeliveryWindow] = useState('Within 30 mins after payment')
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({})
  const [pendingSelfie, setPendingSelfie] = useState(false)

  const template = CATEGORY_TEMPLATES[category]

  const fillSampleDeal = (targetCat: DealCategory) => {
    setCategory(targetCat)
    if (targetCat === 'tickets') {
      setTitle('Dhaka Music Night — 1 VIP Ticket')
      setPrice('2500')
      setDurationDays('3')
      setDeliveryWindow('Right after payment')
      setFieldValues({
        event: 'Dhaka Music Night 2027 (VIP)',
        venue: 'Army Stadium, Dhaka',
        datetime: '22 Jan 2027 · 06:00 PM',
        seatRef: 'VIP-C12 · PNR-DMN-5190',
        transfer: 'Official PDF + QR code transfer',
        policy: '100% valid unused ticket',
      })
    } else {
      setTitle('Pro Design Cloud — 6 Month License')
      setPrice('1900')
      setDurationDays('180')
      setDeliveryWindow('Within 1 hour after payment')
      setFieldValues({
        software: 'Pro Design Cloud Suite',
        plan: 'Personal Plan · Global',
        duration: '6 Months',
        activation: 'Invite sent to buyer email',
        licenseKey: 'PDC-4489-K201-BD27',
        warranty: 'Free replace if revoked in 30 days',
      })
    }
  }

  const handleProceed = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !Number(price) || Number(price) <= 0) return
    // Open mandatory private deal selfie before creating room
    setPendingSelfie(true)
  }

  const finalizeWithSelfie = async (sellerSelfie: string) => {
    const proposalFields = template.fields.map((f) => ({
      key: f.key,
      label: f.label,
      value: fieldValues[f.key]?.trim() || 'Confirmed inside room',
      maskedUntilLocked: f.maskedUntilLocked,
    }))
    // Immediately close selfie modal & return to main form / background save
    setPendingSelfie(false)
    onClose()
    void createDealRoom(
      {
        category,
        title: title.trim(),
        price: Number(price),
        durationDays: Math.max(1, Number(durationDays) || template.defaultDurationDays),
        deliveryWindow: deliveryWindow.trim(),
        proposalFields,
        checklistLabels: template.checklist,
        sellerSelfie,
      },
      !stayInDashboard,
    )
  }

  if (pendingSelfie) {
    return (
      <DealSelfieModal
        role="seller"
        userName={user.name}
        onCancel={() => setPendingSelfie(false)}
        onCaptured={finalizeWithSelfie}
      />
    )
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.3rem' }}>Create New Deal Room</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              You will be the Seller. Next step takes a quick private selfie (Admin only).
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillSampleDeal('tickets')}>
            <Sparkles size={13} /> Fill Sample Ticket
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillSampleDeal('subscriptions')}>
            <Sparkles size={13} /> Fill Sample License
          </button>
        </div>

        <form onSubmit={handleProceed} style={{ display: 'grid', gap: 14 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            {(['tickets', 'subscriptions'] as const).map((catKey) => {
              const t = CATEGORY_TEMPLATES[catKey]
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`cat-pick-btn ${category === catKey ? 'active' : ''}`}
                  onClick={() => { setCategory(catKey); setFieldValues({}) }}
                >
                  {catKey === 'tickets' ? <Ticket size={18} /> : <KeyRound size={18} />}
                  <div><strong>{t.name}</strong><span>{t.tagline}</span></div>
                </button>
              )
            })}
          </div>

          <div className="field">
            <label htmlFor="crm-t">Title</label>
            <input id="crm-t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div className="field">
              <label htmlFor="crm-p">Price (৳)</label>
              <input id="crm-p" type="number" min="1" className="input" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="crm-w">Delivery Time</label>
              <input id="crm-w" className="input" value={deliveryWindow} onChange={(e) => setDeliveryWindow(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="crm-dur">Valid Duration (Days — blocks fake claims after expiry)</label>
              <input id="crm-dur" type="number" min="1" className="input" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} />
            </div>
          </div>

          <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg-soft)', border: '1px solid var(--border)', display: 'grid', gap: 8 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--green-800)' }}>
              {template.shortName} Details
            </div>
            <div className="grid-2" style={{ gap: 8 }}>
              {template.fields.map((f) => (
                <div key={f.key} className="field">
                  <label htmlFor={`crm-${f.key}`} style={{ fontSize: '0.76rem' }}>{f.label}</label>
                  <input
                    id={`crm-${f.key}`}
                    className="input"
                    placeholder={f.placeholder}
                    value={fieldValues[f.key] ?? ''}
                    onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary"><Plus size={16} /> Next: Private Selfie</button>
          </div>
        </form>
      </div>
    </div>
  )
}
