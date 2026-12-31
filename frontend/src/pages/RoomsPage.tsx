import {
  ArrowRight,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  Search,
  Ticket,
} from 'lucide-react'
import { useState } from 'react'
import { CreateRoomModal } from '../components/CreateRoomModal'
import { VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'
import { useActionBusy } from '../hooks/useActionBusy'
import type { DealStatus } from '../types'

function statusBadge(status: DealStatus) {
  if (status === 'completed') return <span className="pill pill-green">Done</span>
  if (status === 'disputed') return <span className="pill pill-danger">Frozen</span>
  if (status === 'refunded') return <span className="pill pill-neutral">Refunded</span>
  if (status === 'delivered') return <span className="pill pill-gold">Checking (6h)</span>
  if (status === 'escrow_funded') return <span className="pill pill-green">Paid TrustPay</span>
  if (status === 'proposal_locked') return <span className="pill pill-gold">Locked</span>
  return <span className="pill pill-neutral">Open</span>
}

export function RoomsPage() {
  const { rooms, openRoom, joinRoomByCode, canAccessRoom, isAuthenticated, navigate } = useApp()
  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const { isBusy, run } = useActionBusy()

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    await run('join', async () => {
      const res = await joinRoomByCode(joinCode)
      if (!res.ok) setJoinError(res.error ?? 'Cannot open this room.')
    })
  }

  return (
    <section className="section" style={{ paddingTop: 40 }}>
      <div className="container" style={{ maxWidth: 1080 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 22 }}>
          <div>
            <span className="eyebrow"><Lock size={14} /> Private Deal Rooms</span>
            <h1 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.2rem)', marginBottom: 4 }}>
              Create or Join a Deal Room
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
              Deals are never deleted. Once locked, only the Buyer and Seller can enter.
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

        <form onSubmit={handleJoin} className="card" style={{ padding: 14, display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 22 }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              className="input mono"
              style={{ paddingLeft: 36 }}
              placeholder="Enter Room ID (Try open room: TM-TKT-309)"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(e.target.value)
                setJoinError('')
              }}
            />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={isBusy('join')}>
            {isBusy('join') ? <Loader2 size={16} className="spin-icon" /> : <ArrowRight size={16} />}
            {isBusy('join') ? 'Opening...' : 'Join Room'}
          </button>
          {joinError && (
            <div style={{ width: '100%', fontSize: '0.82rem', color: 'var(--danger-700)', fontWeight: 600 }}>
              {joinError}
            </div>
          )}
        </form>

        <div style={{ display: 'grid', gap: 14 }}>
          {rooms.map((room) => {
            const Icon = room.category === 'tickets' ? Ticket : KeyRound
            const allowed = canAccessRoom(room)
            return (
              <div
                key={room.id}
                className="card card-pad room-list-row"
                style={{ cursor: allowed ? 'pointer' : 'not-allowed', opacity: allowed ? 1 : 0.72 }}
                onClick={async () => {
                  const res = await openRoom(room.id)
                  if (!res.ok) setJoinError(res.error ?? '')
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                  <div className={`icon-box ${room.category === 'subscriptions' ? 'gold' : ''}`} style={{ marginBottom: 0 }}>
                    {allowed ? <Icon size={20} /> : <Lock size={19} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--green-800)' }}>
                        {room.id}
                      </span>
                      {statusBadge(room.status)}
                      {!allowed && <span className="pill pill-danger" style={{ fontSize: '0.68rem' }}>Private · No Entry</span>}
                    </div>
                    <h3 style={{ fontSize: '1.03rem', marginTop: 3 }}>{room.title}</h3>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 2 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        Seller: {room.sellerName} {room.sellerVerified && <VerifiedBadge size={12} />}
                      </span>
                      <span>Buyer: {room.buyerName ?? 'Open for buyer'}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div className="price">{formatBDT(room.price)}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                      {CATEGORY_TEMPLATES[room.category].shortName}
                    </div>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={!allowed}>
                    {allowed ? 'Open' : 'Locked'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showCreate && <CreateRoomModal onClose={() => setShowCreate(false)} />}
    </section>
  )
}
