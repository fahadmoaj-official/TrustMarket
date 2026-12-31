import {
  Camera,
  LayoutDashboard,
  Lock,
  Plus,
  Scale,
  Star,
  UserCheck,
} from 'lucide-react'
import { useState } from 'react'
import { DashboardShell, type SidebarNavItem } from '../components/DashboardShell'
import { ReliabilityCard } from '../components/ReliabilityCard'
import { StatusPill, VerifiedBadge } from '../components/VerifiedBadge'
import { useApp } from '../context/useApp'
import { CATEGORY_TEMPLATES, formatBDT } from '../data/seed'

type UserSection = 'overview' | 'rooms' | 'disputes' | 'verify'

export function UserDashboard() {
  const { user, rooms, disputes, navigate, openRoom } = useApp()
  const [section, setSection] = useState<UserSection>('overview')

  const myRooms = rooms.filter((r) => r.sellerId === user.id || r.buyerId === user.id)
  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Trust Profile', icon: <LayoutDashboard size={17} /> },
    { id: 'rooms', label: 'My Deal Rooms', icon: <Lock size={17} />, badge: myRooms.length },
    { id: 'disputes', label: 'Disputes & Proof', icon: <Scale size={17} />, badge: disputes.filter((d) => d.status !== 'resolved').length },
    { id: 'verify', label: 'Identity KYC', icon: <UserCheck size={17} /> },
  ]

  return (
    <DashboardShell
      title="My Trust Profile"
      roleLabel={user.verificationStatus === 'verified' ? 'Verified Member' : 'Unverified Member'}
      roleTone={user.verificationStatus === 'verified' ? 'buyer' : 'client'}
      items={navItems}
      activeId={section}
      onSelect={(id) => setSection(id as UserSection)}
    >
      <div className="dash-head">
        <div>
          <span className="eyebrow">Unified Buyer &amp; Seller Account · {user.email}</span>
          <h1 style={{ fontSize: 'clamp(1.45rem, 2.4vw, 1.95rem)' }}>
            {navItems.find((n) => n.id === section)?.label}
          </h1>
        </div>
        <StatusPill status={user.verificationStatus} />
      </div>

      {section === 'overview' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="grid-2" style={{ gap: 20, alignItems: 'start' }}>
            <ReliabilityCard profile={user} />

            <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
              <h2 style={{ fontSize: '1.08rem' }}>Quick Actions</h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Use the same account to create a deal room as a seller or join a room ID as a buyer.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('rooms')}>
                  <Plus size={15} /> Create / Join Room
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('verify')}>
                  <Camera size={15} /> Verify Identity
                </button>
              </div>

              {user.reviews.length > 0 && (
                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)', display: 'grid', gap: 8 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>Recent Verified Reviews</div>
                  {user.reviews.map((rev) => (
                    <div key={rev.id} className="mini-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
                          {rev.fromName} {rev.fromVerified && <VerifiedBadge size={12} />}
                        </strong>
                        <span style={{ color: '#D97706', display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.78rem' }}>
                          <Star size={12} fill="#F59E0B" /> {rev.rating}.0
                        </span>
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{rev.comment}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'rooms' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate('rooms')}>
              <Plus size={15} /> New Deal Room
            </button>
          </div>
          {(myRooms.length ? myRooms : rooms).map((r) => (
            <div key={r.id} className="card card-pad room-list-row" style={{ cursor: 'pointer' }} onClick={() => openRoom(r.id)}>
              <div>
                <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--green-800)', fontWeight: 700 }}>{r.id}</span>
                <h3 style={{ fontSize: '1rem' }}>{r.title}</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {CATEGORY_TEMPLATES[r.category].name} · Role: {r.sellerId === user.id ? 'Seller' : 'Buyer'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <strong className="price">{formatBDT(r.price)}</strong>
                <span className="pill pill-green">{r.status.replace('_', ' ')}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'disputes' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.08rem' }}>Evidence-Based Disputes</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('disputes')}>
              Open Full Center →
            </button>
          </div>
          {disputes.map((d) => (
            <div key={d.id} className="mini-row">
              <div>
                <strong>{d.roomTitle}</strong>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {d.id} · Room {d.roomId} · {formatBDT(d.amount)}
                </div>
              </div>
              <span className={`pill ${d.status === 'resolved' ? 'pill-green' : 'pill-danger'}`}>
                {d.status === 'resolved' ? d.resolution.replace('_', ' ') : 'Frozen'}
              </span>
            </div>
          ))}
        </div>
      )}

      {section === 'verify' && (
        <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
          <h2 style={{ fontSize: '1.15rem' }}>Live Camera Identity Verification</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Verify once to earn your TrustMark badge and unlock both buying &amp; selling inside Deal Rooms. Gallery uploads are disabled.
          </p>
          <button type="button" className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={() => navigate('verify')}>
            <Camera size={16} /> Open Verification Center →
          </button>
        </div>
      )}
    </DashboardShell>
  )
}
