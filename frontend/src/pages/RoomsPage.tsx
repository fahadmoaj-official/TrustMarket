import {
  ArrowRight,
  KeyRound,
  Lock,
  Plus,
  Search,
  Ticket,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'
import type { DealCategory, DealStatus } from '../types'

function statusBadge(status: DealStatus) {
  if (status === 'completed') return <span className="pill pill-green">Completed</span>
  if (status === 'disputed') return <span className="pill pill-danger">Disputed · Frozen</span>
  if (status === 'refunded') return <span className="pill pill-neutral">Refunded</span>
  if (status === 'delivered') return <span className="pill pill-gold">Awaiting Verification</span>
  if (status === 'escrow_funded') return <span className="pill pill-green">Escrow Secured</span>
  if (status === 'proposal_locked') return <span className="pill pill-gold">Proposal Locked</span>
  return <span className="pill pill-neutral">Proposal Draft</span>
}

export function RoomsPage() {
  const { rooms, openRoom, joinRoomByCode, createDealRoom, isAuthenticated, navigate } = useApp()
  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  // Create Deal Room state
  const [category, setCategory] = useState<DealCategory>('tickets')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [deliveryWindow, setDeliveryWindow] = useState('Within 1 hour of escrow lock')
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({})

  const template = CATEGORY_TEMPLATES[category]

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault()
    const res = joinRoomByCode(joinCode)
    if (!res.ok) setJoinError(res.error ?? 'Room not found.')
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const numericPrice = Number(price)
    if (!title.trim() || !numericPrice || numericPrice <= 0) return
    const proposalFields = template.fields.map((f) => ({
      key: f.key,
      label: f.label,
      value: fieldValues[f.key]?.trim() || 'To be confirmed in room',
      maskedUntilLocked: f.maskedUntilLocked,
    }))
    createDealRoom({
      category,
      title: title.trim(),
      price: numericPrice,
      deliveryWindow: deliveryWindow.trim(),
      proposalFields,
      checklistLabels: template.checklist,
    })
    setShowCreate(false)
    setTitle('')
    setPrice('')
    setFieldValues({})
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 1080 }}>
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
          <div>
            <span className="eyebrow">
              <Lock size={14} /> Private Deal Rooms
            </span>
            <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 4 }}>
              Create or Join a Transaction Room
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Share a unique Room ID with your counterparty to lock a preset proposal and transact safely.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => (isAuthenticated ? setShowCreate(true) : navigate('login'))}
          >
            <Plus size={17} /> Create Deal Room
          </button>
        </div>

        {/* Join By Code Bar */}
        <form onSubmit={handleJoin} className="card" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="input mono"
              style={{ paddingLeft: 36 }}
              placeholder="Paste Room ID (e.g. TM-TKT-204 or TM-SUB-881)"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value)
                setJoinError('')
              }}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Join Room <ArrowRight size={16} />
          </button>
          {joinError && (
            <div style={{ width: '100%', fontSize: '0.8rem', color: 'var(--danger-700)' }}>{joinError}</div>
          )}
        </form>

        {/* Room List */}
        <div style={{ display: 'grid', gap: 14 }}>
          {rooms.map((room) => {
            const Icon = room.category === 'tickets' ? Ticket : KeyRound
            return (
              <div
                key={room.id}
                className="card card-pad room-list-row"
                style={{ cursor: 'pointer' }}
                onClick={() => openRoom(room.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                  <div className={`icon-box ${room.category === 'subscriptions' ? 'gold' : ''}`} style={{ marginBottom: 0 }}>
                    <Icon size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--green-800)' }}>
                        {room.id}
                      </span>
                      {statusBadge(room.status)}
                    </div>
                    <h3 style={{ fontSize: '1.05rem', marginTop: 3 }}>{room.title}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Seller: {room.sellerName} {room.sellerVerified && <VerifiedBadge size={12} />}
                      </span>
                      <span>Buyer: {room.buyerName ?? 'Waiting to join'}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price">{formatBDT(room.price)}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {CATEGORY_TEMPLATES[room.category].shortName}
                    </div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm">
                    Enter <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Create Deal Room Modal */}
      {showCreate && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowCreate(false)}>
          <div className="modal-panel" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <h2 style={{ fontSize: '1.35rem' }}>Create New Deal Room</h2>
                <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                  Choose a category preset to generate a structured proposal &amp; shareable Room ID.
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCreate(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} style={{ display: 'grid', gap: 15 }}>
              {/* Category Picker */}
              <div className="grid-2" style={{ gap: 10 }}>
                {(['tickets', 'subscriptions'] as const).map((catKey) => {
                  const t = CATEGORY_TEMPLATES[catKey]
                  const active = category === catKey
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`cat-pick-btn ${active ? 'active' : ''}`}
                      onClick={() => {
                        setCategory(catKey)
                        setFieldValues({})
                      }}
                    >
                      {catKey === 'tickets' ? <Ticket size={18} /> : <KeyRound size={18} />}
                      <div>
                        <strong>{t.name}</strong>
                        <span>{t.tagline}</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="field">
                <label htmlFor="cr-title">Deal Title</label>
                <input
                  id="cr-title"
                  className="input"
                  placeholder={category === 'tickets' ? 'e.g., Concert Pass — 1 VIP Ticket' : 'e.g., Pro Design License — 12 Months'}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="cr-price">Agreed Price (৳ BDT)</label>
                  <input
                    id="cr-price"
                    type="number"
                    min="1"
                    className="input"
                    placeholder="3500"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="cr-eta">Delivery Window</label>
                  <input
                    id="cr-eta"
                    className="input"
                    value={deliveryWindow}
                    onChange={(e) => setDeliveryWindow(e.target.value)}
                  />
                </div>
              </div>

              {/* Preset Proposal Fields */}
              <div style={{ padding: 14, borderRadius: 14, background: 'var(--bg-soft)', border: '1px solid var(--border)', display: 'grid', gap: 10 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--green-800)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Preset {template.shortName} Proposal Details
                </div>
                <div className="grid-2" style={{ gap: 10 }}>
                  {template.fields.map((f) => (
                    <div key={f.key} className="field">
                      <label htmlFor={`f-${f.key}`} style={{ fontSize: '0.78rem' }}>{f.label}</label>
                      <input
                        id={`f-${f.key}`}
                        className="input"
                        placeholder={f.placeholder}
                        value={fieldValues[f.key] ?? ''}
                        onChange={(e) =>
                          setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> Create Room &amp; Get ID
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
