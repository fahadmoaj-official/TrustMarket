import {
  Camera,
  Eye,
  LayoutDashboard,
  Loader2,
  Lock,
  Plus,
  Scale,
  UserCheck,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { CreateRoomModal } from '../components/CreateRoomModal'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { ReliabilityCard } from '../components/ReliabilityCard'
import { StatusPill } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'
import { useActionBusy } from '../hooks/useActionBusy'
import type { DisputeRecord } from '../types'
import { VerifyPage } from './VerifyPage'

type UserSection = 'overview' | 'rooms' | 'disputes' | 'verify'

export function UserDashboard() {
  const { user, rooms, disputes, openRoom } = useApp()
  const [section, setSection] = useState<UserSection>('overview')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedDispute, setSelectedDispute] = useState<DisputeRecord | null>(null)
  const { isBusy, run } = useActionBusy()

  const isVerified = user.verificationStatus === 'verified'
  const myRooms = rooms.filter((r) => r.sellerId === user.id || r.buyerId === user.id)
  const myDisputes = disputes.filter((d) => d.buyerId === user.id || d.sellerId === user.id)

  const strikeBannerTone =
    user.accountState === 'frozen'
      ? 'strike-card-frozen'
      : user.strikes >= 3
        ? 'strike-card-red'
        : user.strikes === 2
          ? 'strike-card-orange'
          : user.strikes === 1
            ? 'strike-card-yellow'
            : ''

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Trust Profile', icon: <LayoutDashboard size={17} /> },
    { id: 'rooms', label: 'My Deal Rooms', icon: <Lock size={17} />, badge: myRooms.length },
    { id: 'disputes', label: 'My Disputes', icon: <Scale size={17} />, badge: myDisputes.length },
    { id: 'verify', label: 'Identity e-KYC', icon: <UserCheck size={17} /> },
  ]

  return (
    <DashboardShell
      title="My Trust Profile"
      roleLabel={isVerified ? `@${user.username} · Verified` : `@${user.username} · Unverified`}
      roleTone={isVerified ? 'buyer' : 'client'}
      items={navItems}
      activeId={section}
      onSelect={(id) => setSection(id as UserSection)}
    >
      <div className="dash-head">
        <div>
          <span className="eyebrow">Profile ID: {user.id} · @{user.username}</span>
          <h1 style={{ fontSize: 'clamp(1.45rem, 2.4vw, 1.95rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <StatusPill status={user.verificationStatus} />
      </div>

      {user.strikes > 0 && (
        <div className={`card card-pad ${strikeBannerTone}`} style={{ marginBottom: 18 }}>
          <strong>
            {user.strikes === 1
              ? 'Strike 1/3 (Yellow Warning) — Please follow deal guidelines carefully.'
              : user.strikes === 2
                ? 'Strike 2/3 (Orange Serious Warning) — Next strike recommends a permanent ban.'
                : 'Strike 3/3 (Deep Red) — Recommended for Permanent Ban! Admin review pending.'}
          </strong>
        </div>
      )}

      {section === 'overview' && (
        <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
          <div className={strikeBannerTone}>
            <ReliabilityCard profile={user} />
          </div>
          <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
            <h2 style={{ fontSize: '1.08rem' }}>Account Controls</h2>
            {!isVerified ? (
              <div style={{ padding: 14, borderRadius: 12, background: 'var(--gold-50)', border: '1px solid var(--gold-200)', display: 'grid', gap: 10 }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--gold-700)', fontWeight: 600 }}>
                  You can browse the site, but must complete e-KYC here before creating or joining any Deal Room.
                </span>
                <button type="button" className="btn btn-gold btn-sm" style={{ justifySelf: 'start' }} onClick={() => setSection('verify')}>
                  <Camera size={15} /> Complete e-KYC Now
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" style={{ justifySelf: 'start' }} onClick={() => { setSection('rooms'); setShowCreateModal(true) }}>
                <Plus size={15} /> Create Deal Here
              </button>
            )}
          </div>
        </div>
      )}

      {section === 'rooms' && (
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Deals stay saved permanently. New rooms open right here inside your dashboard.
            </span>
            {isVerified ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
                <Plus size={15} /> Create Deal Here
              </button>
            ) : (
              <button type="button" className="btn btn-gold btn-sm" onClick={() => setSection('verify')}>
                Verify e-KYC First
              </button>
            )}
          </div>
          {myRooms.length === 0 ? (
            <div className="card card-pad" style={{ color: 'var(--text-muted)' }}>No deal rooms yet.</div>
          ) : (
            myRooms.map((r) => (
              <div key={r.id} className="card card-pad room-list-row" style={{ cursor: 'pointer' }} onClick={() => void run(`open-${r.id}`, () => openRoom(r.id))}>
                <div>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--green-800)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {isBusy(`open-${r.id}`) && <Loader2 size={13} className="spin-icon" />} {r.id}
                  </span>
                  <h3 style={{ fontSize: '1rem' }}>{r.title}</h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {CATEGORY_TEMPLATES[r.category].name} · {r.sellerId === user.id ? 'Seller' : 'Buyer'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <strong className="price">{formatBDT(r.price)}</strong>
                  <span className="pill pill-green">{r.status.replace('_', ' ')}</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'disputes' && (
        <div style={{ display: 'grid', gap: 12 }}>
          {myDisputes.length === 0 ? (
            <div className="card card-pad" style={{ color: 'var(--text-muted)' }}>No disputes linked to your account.</div>
          ) : (
            myDisputes.map((d) => (
              <div key={d.id} className="card card-pad room-list-row">
                <div>
                  <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{d.id} · Room {d.roomId}</span>
                  <h3 style={{ fontSize: '1rem' }}>{d.roomTitle}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{d.reason}</span>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedDispute(d)}>
                  <Eye size={14} /> View Details
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* e-KYC Embedded Directly Inside User Dashboard */}
      {section === 'verify' && <VerifyPage />}

      {showCreateModal && <CreateRoomModal stayInDashboard onClose={() => setShowCreateModal(false)} />}

      {/* User's Private Dispute Detail Modal */}
      {selectedDispute && (() => {
        const room = rooms.find((r) => r.id === selectedDispute.roomId)
        return (
          <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setSelectedDispute(null)}>
            <div className="modal-panel" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ fontSize: '1.25rem' }}>{selectedDispute.roomTitle}</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedDispute(null)}><X size={18} /></button>
              </div>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                <strong>{selectedDispute.reason}:</strong> {selectedDispute.description}
              </p>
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
              {room && (
                <div className="card" style={{ padding: 12 }}>
                  <strong style={{ fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>Locked Deal &amp; Messages</strong>
                  {room.messages.slice(-5).map((m) => (
                    <div key={m.id} style={{ fontSize: '0.8rem', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                      <strong>{m.senderName}:</strong> {m.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      })()}
    </DashboardShell>
  )
}
